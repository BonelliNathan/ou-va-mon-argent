// Adresse publique du site : UNE seule source pour canonical, Open Graph, sitemap, robots.txt, llms.txt et JSON-LD.
// Publié sur GitHub Pages avec le domaine personnalisé https://ou-va-mon-argent.fr/ (fichier public/CNAME). Surcharge possible : SITE_URL=… BASE_PATH=/ou-va-mon-argent/ npm run build
// BASE_PATH = chemin de base servi par l'hébergeur : « / » (domaine personnalisé, et build local) ; « /ou-va-mon-argent/ » seulement pour un site de projet GitHub Pages sans domaine.
export const SITE_URL = (process.env.SITE_URL || 'https://ou-va-mon-argent.fr').replace(/\/$/, '');
export const BASE_PATH = process.env.BASE_PATH || '/';
