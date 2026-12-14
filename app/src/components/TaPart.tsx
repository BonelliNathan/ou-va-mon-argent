// « Ta part » : une ligne au style ticket, « Sur tes X € d'impôt, Y € vont à <mission> ».
// L'impôt vient de l'adresse (?impot=…) ou de la visite en cours ; la répartition suit le budget voté (lib/budget.ts).
// Sans impôt connu : un lien vers le simulateur. La hauteur est réservée pour qu'aucun à-coup ne suive le chargement.
import { useState, type CSSProperties } from 'react';
import { href } from '../App';
import { court, MISSION_APD, MISSION_DETTE, type Simulateur } from '../lib/budget';
import { frNum } from '../lib/format';
import { useJson } from '../lib/data';
import { impotCourant, partsMissions } from '../lib/maPart';
import { partFoyersDepasses, type DecilesIr } from '../lib/foyers';
import deciles from '../data/deciles-ir.json';
import type { Terme as CleTerme } from '../lib/termes';
import { Terme } from '../ui';
import { suivreCta, suivrePartage } from '../lib/analytics';

const NB = '\u00a0';
const eur = (n: number) => `${frNum(n, 0)}${NB}€`;
const METHODE = '/methode/#mon-argent-la-repartition';
/** Mots techniques qui ont une définition dans le glossaire. */
const TERME_DE: Record<string, CleTerme> = { [MISSION_APD]: 'APD', [MISSION_DETTE]: 'charge de la dette' };

export function lireImpotCourant(): number | null {
  return typeof window === 'undefined' ? null : impotCourant(window.location.search);
}

/** `impot` : valeur déjà connue de la page (sinon lue dans l'adresse). `missions` : noms exacts des missions de l'État. */
export function TaPart({ missions, impot: impotPage, note }: { missions: string[]; impot?: number | null; note?: string }) {
  const { data: sim } = useJson<Simulateur>('simulateur.json');
  const [impotUrl] = useState(lireImpotCourant);
  const impot = impotPage ?? impotUrl;
  const parts = sim && impot ? partsMissions(sim, impot, missions) : [];
  const connu = parts.length > 0 && impot != null;
  const depasses = connu && missions.length > 1 ? partFoyersDepasses(impot, deciles as DecilesIr) : null;
  // Lignes réservées à 360 px : phrase (3), lien (1), note éventuelle (3) ; ou une ligne par mission avec la phrase des foyers (2), son titre et son lien.
  const style = { '--ta-lignes': missions.length > 1 ? missions.length + 5 : note ? 6 : 3 } as CSSProperties;
  return (
    <div className="ta-part" style={style} data-ta-part={connu ? 'oui' : 'non'}>
      {connu ? (
        <>
          {parts.length === 1 ? (
            <p className="ta-part__phrase">
              Sur tes <strong className="tnum">{eur(impot)}</strong> d’impôt, <strong className="tnum">{eur(parts[0].montant)}</strong> vont à la <Terme t="mission">mission</Terme> «{NB}{TERME_DE[parts[0].nom] ? <Terme t={TERME_DE[parts[0].nom]}>{court(parts[0].nom)}</Terme> : court(parts[0].nom)}{NB}».
            </p>
          ) : (
            <>
              {depasses != null && <p className="ta-part__phrase">Tu paies plus d’impôt sur le revenu qu’environ <strong className="tnum">{depasses}{NB}%</strong> des foyers (revenus {deciles.meta.annee_revenus}).</p>}
              <p className="ta-part__phrase">Sur tes <strong className="tnum">{eur(impot)}</strong> d’impôt sur le revenu :</p>
              {parts.map((m) => (
                <div className="ta-ligne" key={m.nom}>
                  <span className="ta-ligne__label">{TERME_DE[m.nom] ? <Terme t={TERME_DE[m.nom]}>{court(m.nom)}</Terme> : court(m.nom)}</span>
                  <span className="ta-ligne__dots" aria-hidden="true" />
                  <span className="ta-ligne__val tnum">{eur(m.montant)}</span>
                </div>
              ))}
            </>
          )}
          {note && <p className="ta-part__note">{note}</p>}
          <p className="ta-part__calcul"><a href={href(METHODE)}>Comment c’est calculé</a></p>
        </>
      ) : (
        <p className="ta-part__phrase">Combien de ton impôt va ici ? <a href={href('/mon-argent/')} onClick={() => suivreCta('ta_part_calculer')}>Calcule ta part</a></p>
      )}
    </div>
  );
}

/** Bouton « Partager mon ticket » : copie l'adresse de la page avec ?impot= (rien d'autre : pas de revenu, pas de nom). */
export function PartagerTicket({ impot }: { impot: number }) {
  const [etat, setEtat] = useState('');
  const copier = async () => {
    const url = `${window.location.origin}${window.location.pathname}?impot=${Math.round(impot)}`;
    suivrePartage('ticket_link');
    try { await navigator.clipboard.writeText(url); setEtat('Lien copié.'); } catch { setEtat('Copie impossible : copie l’adresse de la barre du navigateur.'); }
  };
  return (
    <span className="ta-part__partage">
      <button type="button" className="ta-part__bouton" onClick={copier} data-partager-ticket>Partager mon ticket</button>
      <span role="status" aria-live="polite" className="ta-part__etat">{etat}</span>
    </span>
  );
}
