// Mesure d'audience sans cookie : PostHog (projet dédié, hébergé dans l'UE), mémoire seule, aucune donnée personnelle.
// track() ne fait rien en test ni en développement : seul le site publié (import.meta.env.PROD) envoie des événements.
// L'envoi (analytics-envoi.ts, quelques Ko, sans posthog-js) est chargé à part, après le chargement de la page :
// les événements émis avant son arrivée attendent dans une file.

export type Proprietes = Record<string, string | number | boolean | null>;
type Envoi = (evenement: string, proprietes: Proprietes) => void;

/** Clé publique du projet « Où va mon argent » (id 400399). Une clé publique PostHog n'ouvre que l'envoi d'événements. */
export const CLE_PROJET = 'phc_uL6vgCLqZYWpeMBQn5L8fz5N8MYXNJvEN7xerahsn2vx';
/** Contrat de vie privée de la mesure : mémoire seule, pas de capture automatique, pas d'enregistrement de session ; api_host : serveur UE. */
export const OPTIONS_POSTHOG = {
  api_host: 'https://eu.i.posthog.com',
  persistence: 'memory',
  autocapture: false,
  capture_pageview: false,
  capture_pageleave: true,
  disable_session_recording: true,
} as const;

/** Fabrique un suivi : `actif` dit si l'on envoie, `envoyer` fait l'envoi. Séparé du client réel pour être testable. */
export function creerSuivi({ actif, envoyer }: { actif: () => boolean; envoyer: Envoi }) {
  let contexte: Proprietes = {};
  const dejaEnvoyes = new Set<string>();
  /** Propriétés communes (page, mode) ajoutées à chaque événement ; celles de l'appel l'emportent. */
  const definirContexte = (proprietes: Proprietes) => { contexte = proprietes; };
  const track = (evenement: string, proprietes: Proprietes = {}) => {
    if (actif()) envoyer(evenement, { ...contexte, ...proprietes });
  };
  /** Une seule fois par session (par chargement du site) pour une même clé. */
  const trackUneFois = (cle: string, evenement: string, proprietes: Proprietes = {}) => {
    if (dejaEnvoyes.has(cle)) return;
    dejaEnvoyes.add(cle);
    track(evenement, proprietes);
  };
  return { track, trackUneFois, definirContexte, page: () => contexte.page ?? null };
}

const CLES_ADRESSE = ['$current_url', '$referrer', '$initial_current_url', '$initial_referrer'];
type Lot = Record<string, unknown> | undefined;

/** Adresse sans paramètres : un lien partagé du simulateur contient des réponses (?rev=…, ?impot=…), qui ne doivent pas partir. */
export function sansRequete(adresse: unknown): unknown {
  if (typeof adresse !== 'string') return adresse;
  try { const u = new URL(adresse); u.search = ''; return u.toString(); } catch { return adresse; }
}

function nettoyerLot(lot: Lot) {
  if (lot) for (const cle of CLES_ADRESSE) if (cle in lot) lot[cle] = sansRequete(lot[cle]);
}

/** Dernier filtre avant envoi (option before_send de PostHog) : retire les paramètres d'adresse de l'événement. */
export function nettoyerEvenement<T extends { properties?: Lot; $set?: Lot; $set_once?: Lot } | null>(evenement: T): T {
  if (evenement) for (const lot of [evenement.properties, evenement.$set, evenement.$set_once]) nettoyerLot(lot);
  return evenement;
}

/** Visite à ne pas compter : navigateur piloté par un script (navigator.webdriver), ?no_track dans l'adresse, ou build servi en local.
 *  forcer (build de mesure seulement, VITE_FORCE_TRACK=1) lève l'exclusion pour que Lighthouse voie le coût réel de la mesure d'audience. */
export function estVisiteExclue({ webdriver, recherche, hote, forcer = false }: { webdriver: boolean; recherche: string; hote: string; forcer?: boolean }): boolean {
  if (forcer) return false;
  return webdriver || new URLSearchParams(recherche).has('no_track') || HOTES_LOCAUX.includes(hote);
}
const HOTES_LOCAUX = ['localhost', '127.0.0.1', '[::1]'];

/** Build de mesure de performance : jamais actif dans le build publié (variable absente). */
export const suiviForce = () => import.meta.env?.VITE_FORCE_TRACK === '1';
/** Serveur de réception : celui du projet, ou un puits local pour les builds de mesure (VITE_ANALYTICS_HOST). */
export const hoteAnalytics = () => import.meta.env?.VITE_ANALYTICS_HOST || OPTIONS_POSTHOG.api_host;
const visiteExclue = () => typeof window !== 'undefined'
  && estVisiteExclue({ webdriver: navigator.webdriver === true, recherche: window.location.search, hote: window.location.hostname, forcer: suiviForce() });
const estProd = () => import.meta.env?.PROD === true && !visiteExclue();
type Contexte = import('./analytics-envoi').Contexte;
type ClientEnvoi = ReturnType<typeof import('./analytics-envoi').creerEnvoi>;
let client: ClientEnvoi | null = null;
const attente: [string, Proprietes, Contexte][] = [];
/** Attente maximale de l'inactivité du navigateur avant de charger l'envoi (ms). */
const DELAI_MAX_INACTIVITE_MS = 3000;

/** Adresse et heure relevées au moment de l'événement : l'envoi, plus tardif, ne doit pas les lire lui-même. */
const contexteActuel = (): Contexte => ({ url: window.location.href, instant: Date.now() });

function envoyerAuClient(evenement: string, proprietes: Proprietes) {
  const contexte = contexteActuel();
  if (client) client.capture(evenement, proprietes, contexte);
  else attente.push([evenement, proprietes, contexte]);
}

/** Exécute l'action une fois la page chargée et le navigateur au repos (3 s au plus) : jamais pendant le premier rendu. */
function apresChargementEtRepos(action: () => void) {
  const auRepos = () => ('requestIdleCallback' in window ? window.requestIdleCallback(action, { timeout: DELAI_MAX_INACTIVITE_MS }) : setTimeout(action, 200));
  if (document.readyState === 'complete') auRepos();
  else window.addEventListener('load', auRepos, { once: true });
}

/** Charge l'envoi des événements et vide la file d'attente. Sans effet hors production. */
export function initAnalytics() {
  if (!estProd()) return;
  apresChargementEtRepos(() => {
    import('./analytics-envoi').then(({ creerEnvoi }) => {
      client = creerEnvoi({ cle: CLE_PROJET, hote: hoteAnalytics() });
      for (const [evenement, proprietes, contexte] of attente.splice(0)) client.capture(evenement, proprietes, contexte);
    }).catch(() => { attente.length = 0; });
  });
}

const suivi = creerSuivi({ actif: estProd, envoyer: envoyerAuClient });
export const { track, trackUneFois, definirContexte } = suivi;

/** Partage : copy_link, native_share, png, pdf ou ticket_link (format : carré ou story, quand il existe). */
export type MethodePartage = 'copy_link' | 'native_share' | 'png' | 'pdf' | 'ticket_link';
export function suivrePartage(method: MethodePartage, format?: string) {
  track('share_clicked', format ? { method, format } : { method });
}

/** Définition d'un terme ou d'une info-bulle ouverte : une fois par terme, par page et par session. */
export function suivreTerme(term: string) {
  trackUneFois(`terme:${suivi.page()}:${term}`, 'term_tooltip_opened', { term });
}

/** Clic sur un lien du site qui mène vers le simulateur ou une autre page (cta : nom stable du bouton). */
export function suivreCta(cta: string) {
  track('outbound_internal_cta_clicked', { cta, from_page: suivi.page() });
}
