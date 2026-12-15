import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { BASE_PATH, SITE_URL } from './site.config.mjs'

/**
 * Précharge les polices vues dès le premier écran (texte courant et titres, alphabet latin de base) :
 * elles arrivent plus tôt, le texte change moins de forme pendant le chargement (moins de décalage visuel).
 */
function prechargerPolices(): Plugin {
  const motifs = [
    /atkinson-hyperlegible-next-latin-wght-normal-.*\.woff2$/, /archivo-narrow-latin-700-normal-.*\.woff2$/,
    /archivo-narrow-latin-600-normal-.*\.woff2$/, /courier-prime-latin-(400|700)-normal-.*\.woff2$/,
  ]
  return {
    name: 'precharger-polices',
    transformIndexHtml: {
      order: 'post',
      handler(_html, ctx) {
        if (!ctx.bundle) return []
        const fichiers = Object.keys(ctx.bundle).filter((f) => motifs.some((m) => m.test(f)))
        return fichiers.map((f) => ({
          tag: 'link',
          attrs: { rel: 'preload', as: 'font', type: 'font/woff2', crossorigin: '', href: BASE_PATH + f },
          injectTo: 'head-prepend' as const,
        }))
      },
    },
  }
}

/**
 * Charge le JavaScript de l'application après le premier affichage (et au plus tard 3 s après load), pas avant : la page pré-rendue est complète et lisible sans lui,
 * et ses premiers pixels (texte, titre) ne dépendent pas de React. Sans cela, le téléchargement et l'exécution de ~200 Ko de scripts
 * entrent dans le chemin du premier affichage (FCP) et du plus grand élément (LCP) mesurés par Lighthouse.
 */
function chargerScriptApresAffichage(): Plugin {
  const deplacer = (html: string) => {
    const entree = html.match(/<script type="module"[^>]*src="([^"]+)"[^>]*><\/script>/)
    if (!entree) return html
    const precharges = [...html.matchAll(/<link rel="modulepreload"[^>]*href="([^"]+)"[^>]*>/g)].map((m) => m[1])
    const injection = 'var d=document,h=d.head,s=d.createElement("script");'
      + JSON.stringify(precharges) + '.forEach(function(u){var l=d.createElement("link");l.rel="modulepreload";l.crossOrigin="";l.href=u;l.setAttribute("data-chargeur","");h.appendChild(l)});'
      + 's.type="module";s.crossOrigin="";s.setAttribute("data-chargeur","");s.src=' + JSON.stringify(entree[1]) + ';h.appendChild(s)'
    // Départ au premier affichage (entrée « paint »), sinon 3 s après load (onglet en arrière-plan, navigateur sans PerformanceObserver).
    const chargeur = '<script>(function(){var fait=0;function go(){if(fait)return;fait=1;' + injection + '}'
      + 'try{new PerformanceObserver(function(l,o){o.disconnect();setTimeout(go,0)}).observe({type:"paint",buffered:true})}catch(e){addEventListener("load",go)}'
      + 'addEventListener("load",function(){setTimeout(go,3000)})})()<\/script>'
    return html.replace(entree[0], chargeur).replace(/<link rel="modulepreload"[^>]*>/g, '')
  }
  let fichierHtml = ''
  return {
    name: 'charger-script-apres-affichage',
    apply: 'build',
    enforce: 'post',
    configResolved(config) { fichierHtml = resolve(config.root, config.build.outDir, 'index.html') },
    // Une fois le build écrit (Vite a ajouté lui-même les liens modulepreload) : on réécrit le modèle dist/index.html,
    // dont le pré-rendu (scripts/prerender.mjs) tire ensuite chaque page.
    closeBundle() { if (existsSync(fichierHtml)) writeFileSync(fichierHtml, deplacer(readFileSync(fichierHtml, 'utf8'))) },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), prechargerPolices(), chargerScriptApresAffichage()],
  // Chemin de base et adresse publique : voir site.config.mjs (une seule source).
  base: BASE_PATH,
  define: { __SITE_URL__: JSON.stringify(SITE_URL) },
  build: {
    rolldownOptions: {
      output: {
        // Découpe : React dans un fichier séparé, mieux mis en cache. Recharts n'a pas de groupe :
        // il reste dans le fichier des vues à graphique, chargé à la demande (src/vues.tsx), pas sur chaque page.
        codeSplitting: {
          groups: [
            { name: 'react', test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/ },
          ],
        },
      },
    },
  },
})
