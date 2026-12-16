// Panneau « Partager » (chargé à la demande au premier clic) : lit le ticket affiché, le redessine en Canvas 2D
// (carré 1080×1080 ou story 1080×1920, mêmes chiffres, même thème clair/sombre), souligne en rouge le total et
// 1 ou 2 lignes, puis partage (Web Share avec fichier), télécharge l'image ou un PDF d'une page, ou copie le lien.
// Aucun serveur, aucun suivi : tout se passe dans le navigateur.
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { LIBELLE_TAILLE_MINI, anneeDuTicket, lienPublic, lisibleSurImage, TAILLES, choisirAvant, taillePolice, ligneUtile, lireNombre, nomFichier, pdfDepuisJpeg, piedImage, textePartage, unite, urlCourte, type Format, type LigneTicket, type ModeleTicket } from '../lib/partage';
import { lireSources } from '../lib/sources';
import { suivrePartage } from '../lib/analytics';

/* ---------- Lecture du ticket affiché ---------- */
function texte(el: Element | null | undefined): string {
  if (!el) return '';
  const c = el.cloneNode(true) as Element;
  c.querySelectorAll('[role="tooltip"], .sr-only, .ui-sr-only').forEach((n) => n.remove());
  c.querySelectorAll('[data-valeur]').forEach((n) => n.replaceWith(n.getAttribute('data-valeur') ?? ''));
  c.querySelectorAll('.ui-metric__unit').forEach((n) => n.prepend(' '));
  return (c.textContent ?? '').replace(/[\s\u00a0\u202f]+/g, ' ').replace(/≈ ?/g, '≈ ').trim();
}

/** Sources et statut d'une ligne : ceux de la ligne, sinon de son groupe, sinon du ticket. */
function provenance(el: Element): { sources: ReturnType<typeof lireSources>; estime: boolean; garde?: boolean } {
  return { sources: lireSources(el.closest('[data-src]')?.getAttribute('data-src')), estime: el.closest('[data-estime]')?.getAttribute('data-estime') === 'oui', garde: el.getAttribute('data-partage') === 'garde' || undefined };
}

export function extraire(ticket: HTMLElement, lien: string): ModeleTicket {
  const p = ticket.querySelector('.ui-metric--primary');
  const valeurTotal = texte(p?.querySelector('.ui-metric__big'));
  const lignes: LigneTicket[] = [];
  ticket.querySelectorAll('.ui-metric:not(.ui-metric--primary), .tk-ligne').forEach((el) => {
    if (el.classList.contains('tk-ligne')) {
      const g = el.closest('.tk-groupe');
      const groupe = texte(g?.querySelector('.tk-groupe__titre'));
      const employeur = !!g?.classList.contains('tk-groupe--employeur');
      const valeur = texte(el.querySelector('.tk-ligne__val'));
      if (ligneUtile(valeur)) lignes.push({ groupe, label: texte(el.querySelector('.tk-ligne__label')), valeur, n: lireNombre(valeur), employeur, ...provenance(el) });
      const dont = el.querySelector('.tk-ligne__dont');
      if (dont && ligneUtile(valeur)) {
        const label = texte(dont.querySelector('abbr'));
        const v = texte(dont).slice(label.length).trim();
        if (ligneUtile(v)) lignes.push({ groupe, label, valeur: v, n: lireNombre(v), dont: true, ...provenance(dont) });
      }
    } else {
      const valeur = texte(el.querySelector('.ui-metric__value'));
      const g = el.closest('.tk-groupe');
      const groupe = g ? texte(g.querySelector('.tk-groupe__titre')) : undefined;
      if (ligneUtile(valeur)) lignes.push({ groupe, label: texte(el.querySelector('.ui-metric__label')), valeur, n: lireNombre(valeur), dont: el.classList.contains('ui-metric--dont') || undefined, repartition: g?.classList.contains('tk-groupe--repartition') || undefined, ...provenance(el) });
    }
  });
  const titre = texte(ticket.querySelector('.ui-ticket__title'));
  const sous = texte(ticket.querySelector('.ui-ticket__sub'));
  const annee = anneeDuTicket(titre, sous);
  return {
    titre, sous,
    total: p ? { label: texte(p.querySelector('.ui-metric__label')), valeur: valeurTotal, n: lireNombre(valeurTotal), hint: texte(p.querySelector('.ui-metric__hint')), ...provenance(p) } : undefined,
    lignes: lignes.filter((l) => lisibleSurImage(l.label, annee)), lien,
  };
}

/* ---------- Dessin ---------- */
const F_TITRE = '"Archivo Narrow", "Arial Narrow", sans-serif';
const F_MONO = '"Courier Prime", "Courier New", monospace';
const F_TEXTE = '"Atkinson Hyperlegible Next Variable", Arial, sans-serif';

function couleurs() {
  const cs = getComputedStyle(document.documentElement);
  const v = (n: string, d: string) => cs.getPropertyValue(n).trim() || d;
  return {
    fond: v('--c-paper', '#f3f2ee'), papier: v('--c-surface', '#fbfaf8'), encre: v('--c-ink', '#1a1a17'), encre2: v('--c-ink-2', '#45453f'),
    muet: v('--c-muted', '#5c5c55'), filet: v('--c-rule', '#1a1a17'), pointille: v('--c-line-strong', '#b9b7ae'),
    rouge: v('--c-accent', '#b8321e'), rougeTexte: v('--c-accent-ink', '#9c2a18'),
  };
}

let polices: Promise<unknown> | null = null;
function chargerPolices() {
  polices ??= Promise.all(['700 60px "Archivo Narrow"', '400 30px "Courier Prime"', '700 30px "Courier Prime"', `400 30px "Atkinson Hyperlegible Next Variable"`, `700 30px "Atkinson Hyperlegible Next Variable"`]
    .map((f) => document.fonts.load(f, 'AÉé€0123456789 ≈·').catch(() => []))).catch(() => null);
  return polices;
}

function couper(ctx: CanvasRenderingContext2D, t: string, max: number): string {
  if (ctx.measureText(t).width <= max) return t;
  let s = t;
  while (s.length > 1 && ctx.measureText(s + '…').width > max) s = s.slice(0, -1);
  return s.trimEnd() + '…';
}

/** Réduit la taille de police (jusqu'à 70 %) pour que le texte tienne, puis coupe si besoin. */
function ajuster(ctx: CanvasRenderingContext2D, t: string, max: number, taille: number, police: string, graisse = 400, mini = 0.7): string {
  const px = taillePolice((p) => { ctx.font = `${graisse} ${p}px ${police}`; return ctx.measureText(t).width; }, max, taille, mini);
  ctx.font = `${graisse} ${px}px ${police}`;
  return couper(ctx, t, max);
}

/** Trait « à la main » sous un texte : légère ondulation, bouts arrondis. */
function trait(ctx: CanvasRenderingContext2D, x0: number, x1: number, y: number, ep: number, couleur: string) {
  const w = x1 - x0;
  ctx.save();
  ctx.strokeStyle = couleur; ctx.lineWidth = ep; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x0 - ep * 0.3, y + ep * 0.25);
  ctx.bezierCurveTo(x0 + w * 0.3, y - ep * 0.45, x0 + w * 0.62, y + ep * 0.55, x1 + ep * 0.3, y - ep * 0.15);
  ctx.stroke();
  ctx.restore();
}

type Item = { type: 'groupe'; texte: string; employeur: boolean } | { type: 'ligne'; l: LigneTicket; i: number };

export async function dessiner(m: ModeleTicket, format: Format, avant: number[]): Promise<HTMLCanvasElement> {
  await chargerPolices();
  const { w: W, h: H } = TAILLES[format];
  const story = format === 'story';
  const C = couleurs();
  const cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const ctx = cv.getContext('2d')!;
  ctx.textBaseline = 'alphabetic';
  // Mise en page pour un facteur de taille k ; en story, on prend le plus grand k qui tient (moins de vide).
  const plan = (k: number) => {
    const x0 = 72, x1 = W - 72, pad = Math.round(52 * k), ix0 = x0 + pad, ix1 = x1 - pad, larg = ix1 - ix0;

    const t = { titre: 50 * k, sous: 27 * k, totLabel: 32 * k, total: story ? Math.round(142 * k) : 132, hint: 27 * k, groupe: 25 * k, label: 34 * k, val: 38 * k, dont: 28 * k };
    const hL = Math.round(58 * k), hDont = Math.round(46 * k), hG = Math.round(52 * k);

    // Hauteur de l'en-tête et du total (fixes), puis des lignes (on retire les moins utiles si ça déborde).
    const hEntete = pad + t.titre + 14 + t.sous + 26 + 10;
    const hTotal = m.total ? 26 + t.totLabel + 14 + t.total * 0.86 + 34 + (m.total.hint ? t.hint + 14 : 0) + 22 : 0;
    const hBrand = story ? 150 : 92, hPied = story ? 190 : 128;
    const dispo = H - hBrand - hPied - hEntete - hTotal - pad - (story ? 120 : 24);

    // Lignes à 0 € retirées d'office (sauf choisies). Carré : liste courte sans titres de groupe (lisible en
    // miniature), part employeur seulement si choisie ; story : le ticket entier, par groupes.
    const nonNul = (i: number) => avant.includes(i) || m.lignes[i].n !== 0;
    let garde = m.lignes.map((_, i) => i).filter(nonNul).filter((i) => story || avant.includes(i) || !(m.lignes[i].employeur || m.lignes[i].repartition || (m.lignes[i].dont && m.lignes[i].groupe)));
    const total0 = garde.length + m.lignes.filter((l, i) => !garde.includes(i) && l.n !== 0).length;
    const items = (ids: number[]): Item[] => {
      const out: Item[] = [];
      let g: string | undefined;
      for (const i of ids) {
        const l = m.lignes[i];
        if (story && l.groupe && l.groupe !== g) out.push({ type: 'groupe', texte: l.groupe, employeur: !!l.employeur });
        g = l.groupe;
        let mere = i - 1; while (mere >= 0 && m.lignes[mere].dont) mere--;
        const orpheline = !!l.dont && !ids.includes(mere); // sous-ligne dont la ligne mère n'est pas gardée
        const label = !story && l.employeur ? `${l.label} (employeur)` : orpheline && mere >= 0 ? `${m.lignes[mere].label}, ${l.label}` : l.label;
        out.push({ type: 'ligne', l: { ...l, label, dont: l.dont && !orpheline }, i });
      }
      return out;
    };
    const hauteur = (its: Item[]) => its.reduce((a, it) => a + (it.type === 'groupe' ? hG : it.l.dont ? hDont : hL), 0);
    const ordreRetrait = garde.filter((i) => !avant.includes(i)).sort((a, b) => {
      const p = (l: LigneTicket) => (l.garde ? 1e6 : 0) + (l.n == null ? 0 : l.dont ? 1 : 2 + l.n / 1e9);
      return p(m.lignes[a]) - p(m.lignes[b]);
    });
    const max = story ? Infinity : 4;
    while ((hauteur(items(garde)) + (garde.length < total0 ? hDont : 0) > dispo || garde.length > max) && ordreRetrait.length) {
      const r = ordreRetrait.shift()!;
      garde = garde.filter((i) => i !== r);
    }
    const retirees = total0 - garde.length;
    const its = items(garde);
    const hPapier = hEntete + hTotal + hauteur(its) + (retirees ? hDont : 0) + pad;
    return { x0, x1, pad, ix0, ix1, larg, t, hL, hDont, hG, hBrand, hPied, retirees, its, hPapier };
  };
  let P = plan(1);
  if (story) for (const k of [1.36, 1.3, 1.24, 1.18]) { P = plan(k); if (P.retirees === 0 && P.hBrand + P.hPapier + P.hPied <= H - 200) break; }
  const { x0, x1, pad, ix0, ix1, larg, t, hL, hDont, hG, hBrand, hPied, retirees, its, hPapier } = P;

  // Fond, puis bloc centré verticalement : marque, ticket, pied.
  ctx.fillStyle = C.fond; ctx.fillRect(0, 0, W, H);
  const bloc = hBrand + hPapier + hPied;
  let y = Math.max(story ? 70 : 34, Math.round((H - bloc) / 2));

  ctx.fillStyle = C.encre; ctx.textAlign = 'center';
  ctx.font = `700 ${story ? 50 : 40}px ${F_TITRE}`;
  ctx.letterSpacing = '2px';
  ctx.fillText('OÙ VA MON ARGENT ?', W / 2, y + (story ? 80 : 54));
  ctx.letterSpacing = '0px';
  y += hBrand;

  // Papier : fond clair, bord fin, bas dentelé.
  const yP = y, yB = y + hPapier, dent = 22;
  ctx.beginPath();
  ctx.moveTo(x0, yP); ctx.lineTo(x1, yP); ctx.lineTo(x1, yB);
  for (let x = x1; x > x0; x -= dent) { ctx.lineTo(Math.max(x0, x - dent / 2), yB + dent / 2); ctx.lineTo(Math.max(x0, x - dent), yB); }
  ctx.closePath();
  ctx.fillStyle = C.papier; ctx.fill();
  ctx.strokeStyle = C.pointille; ctx.lineWidth = 2; ctx.stroke();

  // En-tête
  y = yP + pad + t.titre * 0.82;
  ctx.fillStyle = C.encre; ctx.font = `700 ${t.titre}px ${F_TITRE}`; ctx.textAlign = 'center';
  ctx.fillText(couper(ctx, m.titre.toUpperCase(), larg), W / 2, y);
  y += 14 + t.sous;
  ctx.fillStyle = C.muet;
  ctx.fillText(ajuster(ctx, m.sous, larg, t.sous, F_MONO), W / 2, y);
  y += 26;
  ctx.fillStyle = C.filet; ctx.fillRect(ix0, y, larg, 3); ctx.fillRect(ix0, y + 8, larg, 3);
  y += 10;
  ctx.textAlign = 'left';

  // Total, souligné en rouge
  if (m.total) {
    y += 26 + t.totLabel;
    ctx.fillStyle = C.encre2;
    ctx.fillText(ajuster(ctx, m.total.label, larg, t.totLabel, F_TEXTE, 400, 0.8), ix0, y);
    y += 14 + t.total * 0.86;
    ctx.fillStyle = C.encre; ctx.font = `700 ${t.total}px ${F_TITRE}`;
    const val = couper(ctx, m.total.valeur, larg);
    ctx.fillText(val, ix0, y);
    trait(ctx, ix0, ix0 + ctx.measureText(val).width, y + (story ? 26 : 22), story ? 13 : 11, C.rouge);
    y += 34;
    if (m.total.hint) {
      y += t.hint;
      ctx.fillStyle = C.muet;
      const h = m.total.hint.split(/\. | \(|, environ/)[0].replace(/\.$/, '');
      ctx.fillText(ajuster(ctx, h, larg, t.hint, F_TEXTE, 400, 0.65), ix0, y);
      y += 14;
    }
    y += 22;
    ctx.strokeStyle = C.pointille; ctx.lineWidth = 2; ctx.setLineDash([8, 7]);
    ctx.beginPath(); ctx.moveTo(ix0, y - 10); ctx.lineTo(ix1, y - 10); ctx.stroke(); ctx.setLineDash([]);
  }

  // Lignes
  for (const it of its) {
    if (it.type === 'groupe') {
      if (it.employeur) { ctx.fillStyle = C.filet; ctx.fillRect(ix0, y + 4, larg, 2); ctx.fillRect(ix0, y + 10, larg, 2); }
      ctx.fillStyle = C.muet;
      ctx.fillText(ajuster(ctx, it.texte, larg, t.groupe, F_MONO, 700, 0.6), ix0, y + hG - 14);
      y += hG;
      continue;
    }
    const { l } = it;
    const on = avant.includes(it.i);
    const fl = l.dont ? t.dont : t.label, fv = l.dont ? t.dont : t.val;
    const yl = y + (l.dont ? hDont : hL) - (l.dont ? 14 : 18);
    const xl = ix0 + (l.dont ? 28 : 0);
    ctx.font = `700 ${fv}px ${F_MONO}`;
    const wv = ctx.measureText(l.valeur).width;
    ctx.fillStyle = on ? C.rougeTexte : l.dont ? C.encre2 : C.encre;
    ctx.textAlign = 'right'; ctx.fillText(l.valeur, ix1, yl); ctx.textAlign = 'left';
    if (on) trait(ctx, ix1 - wv, ix1, yl + 12, 7, C.rouge);
    ctx.fillStyle = l.dont ? C.encre2 : C.encre;
    const lab = ajuster(ctx, l.label, ix1 - wv - 40 - xl, fl, F_TEXTE, on ? 700 : 400, LIBELLE_TAILLE_MINI);
    ctx.fillText(lab, xl, yl);
    const xd0 = xl + ctx.measureText(lab).width + 12, xd1 = ix1 - wv - 12;
    if (xd1 - xd0 > 16) {
      ctx.fillStyle = C.pointille;
      for (let x = xd0; x < xd1; x += 9) ctx.fillRect(x, yl - 6, 3, 3);
    }
    y += l.dont ? hDont : hL;
  }
  if (retirees) {
    ctx.fillStyle = C.muet; ctx.font = `400 ${t.dont}px ${F_TEXTE}`;
    ctx.fillText(`+ ${retirees} ligne${retirees > 1 ? 's' : ''} sur le site`, ix0, y + hDont - 14);
  }

  // Pied : adresse et source
  y = yB + dent + (story ? 78 : 56);
  ctx.textAlign = 'center';
  ctx.fillStyle = C.encre;
  ctx.fillText(ajuster(ctx, urlCourte(m.lien), W - 80, story ? 32 : 28, F_MONO, 700), W / 2, y);
  y += story ? 50 : 42;
  ctx.fillStyle = C.muet;
  ctx.fillText(ajuster(ctx, piedImage(m, its.flatMap((it) => (it.type === 'ligne' ? [m.lignes[it.i]] : []))), W - 100, story ? 26 : 23, F_TEXTE), W / 2, y);
  return cv;
}

const enBlob = (cv: HTMLCanvasElement, type: string, q?: number) =>
  new Promise<Blob>((ok, ko) => cv.toBlob((b) => (b ? ok(b) : ko(new Error('image'))), type, q));

function telecharger(blob: Blob, nom: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = nom;
  document.body.appendChild(a); a.click(); a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}

/* ---------- Panneau ---------- */
export default function PartagePanneau({ ticket, lien: lienLocal, onClose }: { ticket: HTMLElement; lien: string; onClose: () => void }) {
  const lien = lienPublic(lienLocal);
  const ref = useRef<HTMLDialogElement>(null);
  const titreId = useId();
  const modele = useMemo(() => extraire(ticket, lien), [ticket, lien]);
  const [format, setFormat] = useState<Format>('carre');
  const [avant, setAvant] = useState<number[]>(() => choisirAvant(modele.lignes, 2, modele.total ? unite(modele.total.valeur) : undefined));
  const [img, setImg] = useState<{ url: string; blob: Blob; format: Format } | null>(null);
  const [etat, setEtat] = useState('');
  const peutPartager = useMemo(() => {
    try { return typeof navigator.canShare === 'function' && navigator.canShare({ files: [new File([''], 'a.png', { type: 'image/png' })] }); } catch { return false; }
  }, []);

  useEffect(() => { const d = ref.current; if (d && !d.open) d.showModal(); }, []);
  useEffect(() => {
    let fini = false, url = '';
    dessiner(modele, format, avant).then((cv) => enBlob(cv, 'image/png')).then((blob) => {
      if (fini) return;
      url = URL.createObjectURL(blob);
      setImg({ url, blob, format });
    }).catch(() => setEtat('L’image n’a pas pu être fabriquée.'));
    return () => { fini = true; if (url) window.setTimeout(() => URL.revokeObjectURL(url), 1000); };
  }, [modele, format, avant]);

  const fermer = () => ref.current?.close();
  // Au plus 2 : cocher une 3e ligne décoche la plus ancienne choisie (aucune case désactivée).
  const basculer = (i: number) => setAvant((a) => (a.includes(i) ? a.filter((x) => x !== i) : [...a, i].slice(-2)));
  const nom = nomFichier(modele, format, 'png');

  const partager = async () => {
    if (!img) return;
    const data: ShareData = { files: [new File([img.blob], nom, { type: 'image/png' })], title: 'Où va mon argent ?', text: textePartage(modele), url: lien };
    try {
      if (navigator.canShare?.(data)) { suivrePartage('native_share', format); await navigator.share(data); setEtat(''); }
      else { suivrePartage('png', format); telecharger(img.blob, nom); setEtat('Image téléchargée.'); }
    } catch (e) { if ((e as Error).name !== 'AbortError') setEtat('Le partage n’a pas abouti. Tu peux télécharger l’image.'); }
  };
  const pdf = async () => {
    suivrePartage('pdf', format);
    const cv = await dessiner(modele, format, avant);
    const jpeg = new Uint8Array(await (await enBlob(cv, 'image/jpeg', 0.92)).arrayBuffer());
    const octets = pdfDepuisJpeg(jpeg, cv.width, cv.height, lien, format === 'story' ? 240 : 170);
    telecharger(new Blob([octets as BlobPart], { type: 'application/pdf' }), nomFichier(modele, format, 'pdf'));
    setEtat('PDF téléchargé.');
  };
  const copier = () => {
    suivrePartage('copy_link');
    navigator.clipboard?.writeText(lien).then(() => setEtat('Lien copié.')).catch(() => setEtat('Copie impossible : le lien est ' + lien));
  };

  const desc = `${modele.total ? `${modele.total.label} : ${modele.total.valeur}. ` : ''}${modele.lignes.filter((_, i) => avant.includes(i)).map((l) => `${l.label} : ${l.valeur}`).join('. ')}`;
  return (
    <dialog ref={ref} className="pt" aria-labelledby={titreId} onClose={onClose}>
      <div className="pt__tete">
        <h2 id={titreId} className="pt__titre">Partager ce ticket</h2>
        <button type="button" className="ui-btn ui-btn--ghost pt__fermer" onClick={fermer}>Fermer</button>
      </div>
      <div className="pt__corps">
        <div className={`pt__apercu pt__apercu--${format}`}>
          {img ? <img src={img.url} alt={`Aperçu de l’image (${format === 'carre' ? 'carré' : 'story'}). ${desc}`} width={TAILLES[img.format].w} height={TAILLES[img.format].h} />
            : <span className="pt__charge">Préparation de l’image…</span>}
        </div>
        <div className="pt__reglages">
          <fieldset className="pt__groupe">
            <legend>Format</legend>
            <div className="pt__formats">
              {(['carre', 'story'] as const).map((f) => (
                <button key={f} type="button" className="ui-btn ui-btn--secondary ui-btn--sm" aria-pressed={format === f} onClick={() => setFormat(f)}>
                  {f === 'carre' ? 'Carré (publication)' : 'Story (vertical)'}
                </button>
              ))}
            </div>
          </fieldset>
          <div className="pt__actions">
            {peutPartager && <button type="button" className="ui-btn ui-btn--primary" onClick={partager} disabled={!img}>Partager l’image</button>}
            <button type="button" className={`ui-btn ${peutPartager ? 'ui-btn--secondary' : 'ui-btn--primary'}`} disabled={!img} onClick={() => { if (img) { suivrePartage('png', format); telecharger(img.blob, nom); setEtat('Image téléchargée.'); } }}>Télécharger l’image</button>
            <button type="button" className="ui-btn ui-btn--secondary" onClick={pdf}>Télécharger en PDF</button>
            <button type="button" className="ui-btn ui-btn--secondary" onClick={copier}>Copier le lien</button>
          </div>
          <p className="pt__etat" role="status" aria-live="polite">{etat}</p>
          {modele.lignes.length > 0 && (
            <fieldset className="pt__groupe">
              <legend>Soulignés en rouge, en plus du total (2 au plus)</legend>
              <p className="pt__note" style={{ marginTop: 0 }}>Une 3e case remplace la plus ancienne.</p>
              <ul className="pt__lignes">
                {modele.lignes.map((l, i) => {
                  if (l.n === 0) return null; // lignes à 0 € : absentes de l'image
                  const coche = avant.includes(i);
                  return (
                    <li key={i}>
                      <label className="pt__ligne">
                        <input type="checkbox" checked={coche} onChange={() => basculer(i)} />
                        <span>{l.label}</span> <span className="pt__val tnum">{l.valeur}</span>
                      </label>
                    </li>
                  );
                })}
              </ul>
            </fieldset>
          )}
          <p className="pt__note">L’image est fabriquée sur ton appareil. Rien n’est envoyé{lien.includes('?') ? ' ; le lien contient tes réponses pour refaire le calcul' : ''}.</p>
        </div>
      </div>
    </dialog>
  );
}
