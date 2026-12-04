import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { SimpleView } from './components/SimpleView';
import { DetailedView } from './components/DetailedView';
import { MarchesView } from './components/MarchesView';
import { PrixUnitairesView } from './components/PrixUnitairesView';
import { Hero } from './components/Hero';
import { MonArgentView } from './components/MonArgent';
import { useSimulateur } from './hooks/useSimulateur';
import { useMonArgent } from './hooks/useMonArgent';
import { BrandMark } from './components/Brand';
import { useAide } from './hooks/useAide';
import { useMarches } from './hooks/useMarches';
import { usePrixUnitaires } from './hooks/usePrixUnitaires';
import { EASE_OUT, Tabs } from './ui';
import type { Mode, Sujet } from './lib/types';
import { useThemeMode } from './ui/theme-mode';
import { ThemeToggle } from './ui/ThemeToggle';

const SUJETS: { value: Sujet; label: string; short: string }[] = [
  { value: 'aide', label: 'Aide à l’étranger', short: 'Aide' },
  { value: 'marches', label: 'Marchés publics', short: 'Marchés' },
  { value: 'prix', label: 'Prix unitaires', short: 'Prix' },
];
/** Le simulateur « Mon argent » n'est pas un onglet : on y accède par le bouton « Où va mon argent ? » (#argent). */
const SUJET_IDS: Sujet[] = [...SUJETS.map((x) => x.value), 'argent'];

/** Vue partageable : « #aide » ou « #aide/detaille » dans l'adresse. */
function lireHash(): { sujet: Sujet; mode: Mode } {
  const [a, b] = window.location.hash.replace(/^#/, '').split('/');
  return {
    sujet: (SUJET_IDS as string[]).includes(a) ? (a as Sujet) : 'aide',
    mode: b === 'detaille' ? 'detaille' : 'simple',
  };
}
const MODES: { value: Mode; label: string }[] = [
  { value: 'simple', label: 'Simple' },
  { value: 'detaille', label: 'Détaillé' },
];

/** Hauteur réelle de l'en-tête collant, exposée en --header-h (ancres, sommaire collant). */
function useHeaderHeight(ref: React.RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const set = () => document.documentElement.style.setProperty('--header-h', `${el.getBoundingClientRect().height}px`);
    const ro = new ResizeObserver(set);
    ro.observe(el);
    // La barre des sujets se replie par une transition CSS (grid-template-rows) : on suit la hauteur pendant l'animation.
    el.addEventListener('transitionend', set);
    el.addEventListener('transitionrun', set);
    return () => { ro.disconnect(); el.removeEventListener('transitionend', set); el.removeEventListener('transitionrun', set); };
  }, [ref]);
}

/** État du défilement : `scrolled` (ombre de l'en-tête).
 *  Boucle 6 : le repli de la nav des sujets au défilement sur mobile est désactivé (hauteur d'en-tête fixe,
 *  sommaire collé dessous, aucune collision en descente comme en remontée). */
function useScrollState() {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 8);
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);
  return scrolled;
}

export default function App() {
  const { data, error, loading } = useAide();
  const { data: marches, error: errM } = useMarches();
  const { data: prix, error: errP } = usePrixUnitaires();
  const { data: sim, error: errS } = useSimulateur();
  const argent = useMonArgent();
  const [mode, setMode] = useState<Mode>(() => lireHash().mode);
  const [sujet, setSujet] = useState<Sujet>(() => lireHash().sujet);
  useEffect(() => {
    const h = `#${sujet}${mode === 'detaille' ? '/detaille' : ''}`;
    if (window.location.hash !== h) history.replaceState(null, '', h);
  }, [sujet, mode]);
  useEffect(() => {
    const on = () => { const v = lireHash(); setSujet(v.sujet); setMode(v.mode); };
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  const goArgent = () => { setSujet('argent'); window.scrollTo({ top: 0 }); };
  const scrolled = useScrollState();
  const headerRef = useRef<HTMLElement>(null);
  useHeaderHeight(headerRef);
  const { mode: themeMode, toggle: toggleTheme } = useThemeMode();
  const reduce = useReducedMotion();

  const swap = reduce
    ? {}
    : { initial: { opacity: 0, y: 10 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: -6 }, transition: { duration: 0.22, ease: EASE_OUT } };

  return (
    <>
      <a className="sr-only" href="#contenu">Aller au contenu</a>
      <header ref={headerRef} className="ui-header" data-scrolled={scrolled}>
        <div className="ui-container ui-header__row">
          <a className="ui-brand" href="#aide" aria-label="Où va mon argent, accueil">
            <BrandMark />
            <span>Où va <em>mon argent</em></span>
          </a>
          <nav aria-label="Sujets" className="app-nav">
            <Tabs items={SUJETS} value={sujet} onChange={setSujet} label="Sujet" dataAttr="data-sujet" />
          </nav>
            <a
            className="ui-btn ui-btn--primary app-sim-link"
            href="#argent"
            onClick={(e) => { e.preventDefault(); goArgent(); }}
            aria-current={sujet === 'argent' ? 'page' : undefined}
            data-lien-simulateur
            >
              Où va mon argent&nbsp;?
            </a>
          <div className="app-controls">
            <div className="app-mode">
              <Tabs items={MODES} value={mode} onChange={setMode} label="Mode d’affichage" role="group" variant="brand" dataAttr="data-mode-btn" />
            </div>
            <ThemeToggle mode={themeMode} onToggle={toggleTheme} />
          </div>
        </div>
      </header>

      <main id="contenu" data-density={mode === 'detaille' ? 'compact' : 'comfortable'}>
        <section className={`ui-hero${mode === 'detaille' ? ' ui-hero--compact' : ''}`}>
          <div className="ui-container">
            <Hero sujet={sujet} mode={mode} aide={data} marches={marches} prix={prix} sim={sim} argent={argent} onGoArgent={goArgent} />
          </div>
        </section>

        <div className="ui-container">
          {sujet === 'aide' && loading && <div className="ui-skeleton" style={{ height: 420 }} aria-label="Chargement des données" />}
          {sujet === 'aide' && error && <p className="ui-card ui-error">Impossible de charger aide-app.json ({error}).</p>}
          {sujet === 'marches' && errM && <p className="ui-card ui-error">Impossible de charger offre-unique.json ({errM}).</p>}
          {sujet === 'argent' && errS && <p className="ui-card ui-error">Impossible de charger simulateur.json ({errS}).</p>}
          {sujet === 'prix' && errP && <p className="ui-card ui-error">Impossible de charger prix-unitaires.json ({errP}).</p>}
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={`${sujet}-${mode}`} {...swap}>
              {sujet === 'argent' && sim && <MonArgentView sim={sim} argent={argent} mode={mode} />}
              {sujet === 'prix' && prix && <PrixUnitairesView data={prix} mode={mode} />}
              {sujet === 'marches' && marches && <MarchesView data={marches} mode={mode} />}
              {sujet === 'aide' && data && (mode === 'simple' ? <SimpleView data={data} /> : <DetailedView data={data} />)}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>

      <footer className="ui-footer">
        <div className="ui-container ui-footer__grid">
          <div>
            <a className="ui-brand" href="#aide"><BrandMark /><span>Où va <em>mon argent</em></span></a>
            <p style={{ marginTop: 'var(--sp-3)' }}>Suivre l’argent public, chiffre par chiffre, source par source.</p>
          </div>
          <div>
            <h2 className="ui-footer__title">Sources</h2>
            <p>Loi de finances 2026 (état B), barème de l’impôt sur le revenu 2026, INSEE (population), BCE (taux de change), OCDE DAC2A (aide au développement, M USD courants), DECP (données essentielles de la commande publique), pièces de marchés publiées par les acheteurs.</p>
          </div>
          <div>
            <h2 className="ui-footer__title">Principe</h2>
            <p>Aucun chiffre inventé : chaque donnée vient d’un fichier du projet, avec sa fiabilité et ses limites.</p>
            <p><a href="https://github.com/BonelliNathan/ou-va-mon-argent" target="_blank" rel="noreferrer">Code source et méthode sur GitHub</a></p>
          </div>
        </div>
      </footer>
    </>
  );
}
