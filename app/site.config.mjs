// Adresse publique du site : UNE seule source pour canonical, Open Graph, sitemap, robots.txt, llms.txt et JSON-LD.
// Le site n'est pas encore publié : valeur provisoire. Surcharge possible : SITE_URL=… BASE_PATH=/ou-va-mon-argent/ npm run build
// BASE_PATH = chemin de base servi par l'hébergeur (« / » en local ; « /ou-va-mon-argent/ » pour un site de projet GitHub Pages).
export const SITE_URL = (process.env.SITE_URL || 'https://bonellinathan.github.io/ou-va-mon-argent').replace(/\/$/, '');
export const BASE_PATH = process.env.BASE_PATH || '/';
