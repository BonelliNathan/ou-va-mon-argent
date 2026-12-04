import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'
import { BASE_PATH, SITE_URL } from './site.config.mjs'

/**
 * Précharge les 2 polices vues dès le premier écran (texte courant et titres, alphabet latin de base) :
 * elles arrivent plus tôt, le texte change moins de forme pendant le chargement (moins de décalage visuel).
 */
function prechargerPolices(): Plugin {
  const motifs = [/atkinson-hyperlegible-next-latin-wght-normal-.*\.woff2$/, /archivo-narrow-latin-700-normal-.*\.woff2$/]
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

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), prechargerPolices()],
  // Chemin de base et adresse publique : voir site.config.mjs (une seule source).
  base: BASE_PATH,
  define: { __SITE_URL__: JSON.stringify(SITE_URL) },
  build: {
    rolldownOptions: {
      output: {
        // Découpe : React et motion dans des fichiers séparés, mieux mis en cache. Recharts n'a pas de groupe :
        // il reste dans le fichier des vues à graphique, chargé à la demande (src/vues.tsx), pas sur chaque page.
        codeSplitting: {
          groups: [
            { name: 'motion', test: /node_modules[\\/](motion|framer-motion|motion-dom|motion-utils)/ },
            { name: 'react', test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/ },
          ],
        },
      },
    },
  },
})
