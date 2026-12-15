// Sert dist/ (ou APERCU_DIST, pour comparer avec un autre build) avec `vite preview` pour les scripts de contrôle ; arreter() coupe le serveur.
import { spawn } from 'node:child_process';
import path from 'node:path';
import { BASE_PATH } from '../../site.config.mjs';

export const base = BASE_PATH.endsWith('/') ? BASE_PATH : BASE_PATH + '/';

export async function demarrerApercu(port) {
  const serveur = spawn('npx', ['vite', 'preview', '--port', String(port), '--strictPort', '--host', '127.0.0.1', '--bypass-lock', ...(process.env.APERCU_DIST ? ['--outDir', process.env.APERCU_DIST] : [])], { cwd: path.resolve(import.meta.dirname, '..', '..'), stdio: 'ignore', detached: true });
  const origine = `http://127.0.0.1:${port}`;
  for (let i = 0; i < 80; i++) { try { if ((await fetch(origine + base)).ok) break; } catch { /* attente */ } await new Promise((r) => setTimeout(r, 200)); }
  const arreter = () => { try { process.kill(-serveur.pid); } catch { /* déjà arrêté */ } };
  return { origine, arreter };
}
