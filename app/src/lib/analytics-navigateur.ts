// Environnement du visiteur déduit de l'agent utilisateur : navigateur, système, type d'appareil.
// Mêmes noms que posthog-js (« Mobile Safari », « Mac OS X »…), pour que les analyses PostHog existantes (Appareils) restent valables.

export interface Environnement { $browser: string; $browser_version: number | null; $os: string; $device_type: 'Mobile' | 'Tablet' | 'Desktop' }

const NAVIGATEURS: [RegExp, string][] = [
  [/(?:edg|edga|edgios)\/([\d.]+)/i, 'Microsoft Edge'],
  [/samsungbrowser\/([\d.]+)/i, 'Samsung Internet'],
  [/(?:opr|opera)\/([\d.]+)/i, 'Opera'],
  [/fxios\/([\d.]+)/i, 'Firefox iOS'],
  [/crios\/([\d.]+)/i, 'Chrome iOS'],
  [/firefox\/([\d.]+)/i, 'Firefox'],
  [/(?:chrome|chromium)\/([\d.]+)/i, 'Chrome'],
  [/version\/([\d.]+).*safari/i, 'Safari'],
];

const SYSTEMES: [RegExp, string][] = [
  [/windows/i, 'Windows'],
  [/(?:iphone|ipad|ipod)/i, 'iOS'],
  [/android/i, 'Android'],
  [/cros/i, 'Chrome OS'],
  [/mac os x|macintosh/i, 'Mac OS X'],
  [/linux/i, 'Linux'],
];

function typeAppareil(ua: string, pointsTactiles: number): Environnement['$device_type'] {
  if (/ipad|tablet/i.test(ua) || (/macintosh/i.test(ua) && pointsTactiles > 1) || (/android/i.test(ua) && !/mobile/i.test(ua))) return 'Tablet';
  return /mobi|iphone|ipod|android/i.test(ua) ? 'Mobile' : 'Desktop';
}

/** pointsTactiles : navigator.maxTouchPoints (un iPad récent se présente comme un Mac, avec un écran tactile). */
export function analyserAgent(ua: string, pointsTactiles = 0): Environnement {
  const trouve = NAVIGATEURS.map(([motif, nom]) => ({ m: ua.match(motif), nom })).find((x) => x.m);
  const systeme = SYSTEMES.find(([motif]) => motif.test(ua))?.[1] ?? '';
  const appareil = typeAppareil(ua, pointsTactiles);
  const nom = trouve?.nom === 'Safari' && appareil !== 'Desktop' ? 'Mobile Safari' : (trouve?.nom ?? '');
  return { $browser: nom, $browser_version: trouve?.m ? parseFloat(trouve.m[1]) || null : null, $os: systeme, $device_type: appareil };
}
