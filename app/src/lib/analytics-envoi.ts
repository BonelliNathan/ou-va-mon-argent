// Envoi léger des événements vers PostHog (remplace posthog-js) : lots JSON vers /batch/, sans cookie ni stockage.
// Chargé à part, après le chargement de la page (voir initAnalytics dans analytics.ts), jamais depuis le premier rendu.
import { analyserAgent } from './analytics-navigateur.ts';
import { mesurerIndicateurs, type Indicateur } from './analytics-vitals.ts';
import { nettoyerEvenement, sansRequete } from './analytics';

export type Proprietes = Record<string, unknown>;
/** Où et quand l'événement a eu lieu : relevé au moment de l'appel, pas de l'envoi. */
export interface Contexte { url: string; instant: number }
export interface Reglages { cle: string; hote: string }

const VERSION_ENVOI = 'ovma-1';
const DELAI_LOT_MS = 2 * 1000;
const SESSION_INACTIVE_MS = 30 * 60 * 1000;

/** Adresse sans paramètres : un lien partagé du simulateur contient des réponses (?rev=…, ?impot=…), qui ne doivent pas partir. */
const nettoyerAdresse = (adresse: string) => String(sansRequete(adresse));

export function creerEnvoi({ cle, hote }: Reglages) {
  const idAnonyme = crypto.randomUUID();
  const idFenetre = crypto.randomUUID();
  const env = analyserAgent(navigator.userAgent, navigator.maxTouchPoints);
  let idSession = crypto.randomUUID();
  let dernierInstant = Date.now();
  let lot: object[] = [];
  let minuteur: number | undefined;
  let pageVueDepuis = Date.now();

  const proprietesCommunes = (url: string, instant: number): Proprietes => {
    if (instant - dernierInstant > SESSION_INACTIVE_MS) idSession = crypto.randomUUID();
    dernierInstant = instant;
    const adresse = new URL(url);
    const referent = document.referrer ? nettoyerAdresse(document.referrer) : '$direct';
    return {
      token: cle, distinct_id: idAnonyme, $device_id: idAnonyme, $session_id: idSession, $window_id: idFenetre,
      $process_person_profile: false, $is_identified: false,
      $lib: 'web', $lib_version: VERSION_ENVOI, $raw_user_agent: navigator.userAgent, ...env,
      $current_url: nettoyerAdresse(url), $host: adresse.host, $pathname: adresse.pathname,
      $referrer: referent, $referring_domain: referent === '$direct' ? '$direct' : new URL(referent).host,
      $screen_width: screen.width, $screen_height: screen.height, $viewport_width: innerWidth, $viewport_height: innerHeight,
    };
  };

  const envoyerLot = (balise: boolean) => {
    clearTimeout(minuteur); minuteur = undefined;
    if (!lot.length) return;
    const corps = JSON.stringify({ api_key: cle, batch: lot, sent_at: new Date().toISOString() });
    lot = [];
    const adresse = hote + '/batch/';
    // text/plain : requête « simple », sans pré-vérification CORS.
    if (balise && navigator.sendBeacon?.(adresse, new Blob([corps], { type: 'text/plain' }))) return;
    fetch(adresse, { method: 'POST', body: corps, keepalive: true, headers: { 'content-type': 'text/plain' } }).catch(() => {});
  };

  const capture = (evenement: string, proprietes: Proprietes, contexte: Contexte) => {
    const brut = { event: evenement, uuid: crypto.randomUUID(), timestamp: new Date(contexte.instant).toISOString(), properties: { ...proprietesCommunes(contexte.url, contexte.instant), ...proprietes } };
    lot.push(nettoyerEvenement(brut));
    minuteur ??= setTimeout(() => envoyerLot(false), DELAI_LOT_MS);
  };

  const maintenant = (): Contexte => ({ url: location.href, instant: Date.now() });
  /** Un $pageview démarre le chronomètre de la page ; le $pageleave suivant en donne la durée, comme posthog-js. */
  const suivreEvenement = (evenement: string, proprietes: Proprietes, contexte: Contexte) => {
    if (evenement === '$pageview') pageVueDepuis = contexte.instant;
    capture(evenement, proprietes, contexte);
  };

  // Les indicateurs concernent la page chargée, même s'ils partent plus tard (après une navigation dans l'application).
  const pageMesuree = location.href;
  const terminerIndicateurs = mesurerIndicateurs((indicateurs: Indicateur[]) => {
    const c: Contexte = { url: pageMesuree, instant: Date.now() };
    const proprietes: Proprietes = { $current_url: nettoyerAdresse(c.url) };
    for (const i of indicateurs) {
      Object.assign(proprietes, {
        ['$web_vitals_' + i.name + '_value']: i.value,
        ['$web_vitals_' + i.name + '_event']: { ...i, $current_url: nettoyerAdresse(c.url), timestamp: c.instant, $session_id: idSession, $window_id: idFenetre },
      });
    }
    capture('$web_vitals', proprietes, c);
  });

  // Les indicateurs partent avant le $pageleave et le dernier lot : à la fermeture, il n'y a plus de « plus tard ».
  addEventListener('pagehide', () => {
    terminerIndicateurs();
    const c = maintenant();
    capture('$pageleave', { $prev_pageview_pathname: new URL(c.url).pathname, $prev_pageview_duration: Math.round((c.instant - pageVueDepuis) / 1000) }, c);
    envoyerLot(true);
  });
  addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'hidden') return;
    terminerIndicateurs();
    envoyerLot(true);
  });

  return { capture: suivreEvenement };
}
