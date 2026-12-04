/** Adresse publique du site (app/site.config.mjs), injectée par Vite. */
declare const __SITE_URL__: string;

interface Window {
  /** Instant (performance.now) où le ticket pré-rendu est apparu, ou undefined. */
  __ovmaTicketT0?: () => number | undefined;
}
