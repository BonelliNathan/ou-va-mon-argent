#!/usr/bin/env python3
"""Bloc « À qui on doit la dette » (app/src/data/dette.json).

Source : Banque de France, Webstat, jeu DET2 « Détention par les résidents et les
non-résidents ». Fichier : data/dette/raw/Webstat_Export_fr_DET2.csv (export CSV
long, séparateur « ; », décimale virgule). Aucun chiffre n'est saisi à la main.

Périmètre retenu : titres de l'État (REF_SECTOR=S13111), tous instruments
(CUST_BREAKDOWN=_T : OAT, bons du Trésor, etc.), fréquence trimestrielle.
Les encours sont en valeur de marché (VALUATION=M). Ce n'est pas la dette
publique des administrations publiques au sens de Maastricht (Eurostat).

Unités : pour UNIT=EUR, UNIT_MULT=3, l'observation est en milliers d'euros ;
on convertit en milliards d'euros (diviser par 1e6). UNIT=PC : pourcentages
officiels, utilisés pour contrôler le calcul.

Totaux résidents / non-résidents : séries à maturité T (toutes maturités).
Répartition par secteur résident : ces séries n'existent qu'en court terme (S)
et long terme (L) ; on les additionne. Les agrégats (S12, S12K, S12P, S12Q, S1M)
ne sont pas additionnés aux sous-secteurs, pour éviter un double compte.

Contrôles (le script s'arrête si l'un échoue) :
- total = non-résidents + résidents (à 2 milliers d'euros près) ;
- total = court terme + long terme du monde (W0) ;
- somme des groupes exclusifs de résidents = total résidents ;
- les pourcentages officiels (UNIT=PC) collent au rapport des encours ;
- historique : à chaque trimestre, part officielle ≈ encours non-résidents / encours total
  (tolérance 0,1 point).

Historique, encours total : somme des non-résidents (W1, maturité T) et des résidents
(W2, maturité T). Avant 2017-T3, le total W0 (L + S) ne vaut pas W1 + W2
(2008-T1 : 802,7 contre 997,7 Md€) alors que la part officielle correspond à W1 + W2.
Si W1 ou W2 manque pour un trimestre, le total de ce trimestre est masqué (null).

Lancer : python3 data/dette/build_dette.py

Pour retélécharger le CSV (si le fichier brut est absent) :
1. Ouvrir https://webstat.banque-france.fr/fr/catalogue/det2/
2. Exporter le jeu en CSV, format long, français.
3. Enregistrer sous data/dette/raw/Webstat_Export_fr_DET2.csv
L'API Webstat demande une clé gratuite ; elle n'est pas utilisée ici.
"""
from __future__ import annotations

import csv
import json
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1]))
from lib import invariants  # noqa: E402

R = pathlib.Path(__file__).resolve().parents[2]
SRC = R / "data/dette/raw/Webstat_Export_fr_DET2.csv"

# Groupes exclusifs affichés en mode simple (couvrent 100 % du total).
# « opc » = OPC monétaires (S123) + OPC non monétaires (S124).
# « assurances » = assurances (S128) + fonds de pension (S129) (= S12Q).
# « menages » = ménages, entrepreneurs individuels et ISBLSM (S1M = S14+S15).
# « autres » = le reliquat résident : S11, S13, S125, S126, S127 et _Z.
GROUPES = [
    ("non_residents", "Investisseurs étrangers", "W1", ("S1",), False,
     "En statistique, on les appelle des non-résidents : des prêteurs dont le siège est hors de France (banques, fonds, banques centrales, États, etc.). Le fichier de la Banque de France ne dit pas de quel type de prêteur il s'agit, ni dans quel pays."),
    ("banque_de_france", "Banque de France", "W2", ("S121",), True,
     "Investisseur en France (en statistique : résident). La banque centrale française. Elle détient surtout des titres d'État achetés dans le cadre de la politique monétaire de l'Eurosystème."),
    ("banques", "Banques", "W2", ("S122",), True,
     "Investisseurs en France (en statistique : résidents). Établissements de crédit dont le siège est en France (banques commerciales, au sens de la comptabilité nationale)."),
    ("assurances", "Assurances et fonds de pension", "W2", ("S128", "S129"), True,
     "Investisseurs en France (en statistique : résidents). Assureurs et fonds de pension dont le siège est en France. Une partie de l'épargne des ménages (assurance-vie notamment) passe par cette ligne, pas par « Ménages »."),
    ("opc", "OPC (fonds d'investissement)", "W2", ("S123", "S124"), True,
     "Investisseurs en France (en statistique : résidents). Organismes de placement collectif : fonds d'investissement monétaires et non monétaires, qui placent l'argent de leurs clients dans ces titres."),
    ("menages", "Ménages", "W2", ("S14", "S15"), True,
     "Investisseurs en France (en statistique : résidents). Titres détenus en direct par les ménages, les entrepreneurs individuels et les associations. L'épargne placée via une assurance-vie ou un fonds apparaît dans les lignes Assurances ou OPC, pas ici."),
    ("autres", "Autres", "W2", ("S11", "S13", "S125", "S126", "S127", "_Z"), True,
     "Autres investisseurs en France (en statistique : résidents). Sociétés non financières, administrations publiques (autres que l'État émetteur), autres intermédiaires financiers, et un reliquat « secteur non déterminé » (écart statistique, parfois légèrement négatif)."),
]

DETAIL = [
    ("S11", "Sociétés non financières"),
    ("S13", "Administrations publiques résidentes"),
    ("S121", "Banque de France"),
    ("S122", "Établissements de crédit"),
    ("S123", "OPC monétaires"),
    ("S124", "OPC non monétaires"),
    ("S125", "Autres intermédiaires financiers"),
    ("S126", "Auxiliaires financiers"),
    ("S127", "Institutions financières captives"),
    ("S128", "Assurances"),
    ("S129", "Fonds de pension"),
    ("S14", "Ménages et entrepreneurs individuels"),
    ("S15", "Institutions sans but lucratif au service des ménages"),
    ("_Z", "Secteur résident non déterminé"),
]


def nombre(s: str | None) -> float | None:
    s = (s or "").strip()
    if s == "":
        return None
    return float(s.replace(" ", "").replace("\u202f", "").replace(",", "."))


def md_eur(obs: float, unit_mult: int) -> float:
    # obs × 10^UNIT_MULT euros, converti en milliards.
    return obs * (10 ** unit_mult) / 1e9


def charger(path: pathlib.Path) -> list[dict[str, str]]:
    if not path.is_file():
        sys.exit(
            f"Fichier introuvable : {path}\n"
            "Téléchargez l'export CSV long du jeu DET2 depuis\n"
            "https://webstat.banque-france.fr/fr/catalogue/det2/\n"
            "et enregistrez-le sous ce chemin."
        )
    with path.open(encoding="utf-8-sig", newline="") as f:
        return list(csv.DictReader(f, delimiter=";"))


def index_series(rows: list[dict[str, str]]) -> dict[tuple, dict[str, dict]]:
    """(area, sector, maturity, unit, cust) → {periode: {obs, title, key, updated, unit_mult}}."""
    out: dict[tuple, dict[str, dict]] = {}
    for r in rows:
        if r.get("FREQ") != "Q" or r.get("REF_SECTOR") != "S13111":
            continue
        if r.get("CUST_BREAKDOWN") != "_T":
            continue
        if r.get("INSTR_ASSET") != "F3":
            continue
        key = (r["COUNTERPART_AREA"], r["COUNTERPART_SECTOR"], r["MATURITY"], r["UNIT"], r["CUST_BREAKDOWN"])
        slot = out.setdefault(key, {})
        slot[r["time_period"]] = {
            "obs": nombre(r["obs_value"]),
            "title": r["title_fr"],
            "key": r["series_key"],
            "updated": r["updated_at"],
            "unit_mult": int(r["UNIT_MULT"] or "0"),
            "time_period_end": r["time_period_end"],
        }
    return out


def val(idx, area, sector, maturity, unit, periode):
    rec = idx.get((area, sector, maturity, unit, "_T"), {}).get(periode)
    return rec


def encours_md(idx, area, sector, periode, maturites: tuple[str, ...]) -> tuple[float, list[dict]]:
    """Somme des encours (Md€) pour les maturités demandées. T si elle existe, sinon L+S."""
    pieces = []
    total = 0.0
    for mat in maturites:
        rec = val(idx, area, sector, mat, "EUR", periode)
        if rec is None or rec["obs"] is None:
            continue
        total += md_eur(rec["obs"], rec["unit_mult"])
        pieces.append({"series_key": rec["key"], "title_fr": rec["title"], "maturite": mat, "obs_milliers_eur": rec["obs"]})
    if not pieces:
        raise SystemExit(f"Série EUR introuvable : {area} {sector} {maturites} @ {periode}")
    return total, pieces


def pct_officiel(idx, area, sector, periode) -> float | None:
    rec = val(idx, area, sector, "T", "PC", periode)
    return rec["obs"] if rec and rec["obs"] is not None else None


def dernier_trimestre(idx) -> str:
    periodes = set()
    recs = idx.get(("W2", "S1", "T", "EUR", "_T"), {})
    periodes.update(p for p, r in recs.items() if r["obs"] is not None)
    if not periodes:
        raise SystemExit("Aucun trimestre disponible pour le total résidents (W2/S1/T/EUR).")
    return max(periodes)


TOLERANCE_PART_POINTS = 0.1


def encours_md_si_present(idx, area, periode, maturites: tuple[str, ...]) -> float | None:
    """Encours (Md€) du monde `area`, ou None si aucune série n'existe pour ce trimestre."""
    try:
        md, _ = encours_md(idx, area, "S1", periode, maturites)
    except SystemExit:
        return None
    return md


def total_non_residents_plus_residents(idx, periode) -> float | None:
    """Encours total = non-résidents (W1, T) + résidents (W2, T) ; None si l'un des deux manque."""
    non_residents = encours_md_si_present(idx, "W1", periode, ("T",))
    residents = encours_md_si_present(idx, "W2", periode, ("T",))
    if non_residents is None or residents is None:
        return None
    return non_residents + residents


def historique_non_residents(idx) -> list[dict]:
    """Part et encours des non-résidents, tous les trimestres où l'encours non-résident existe."""
    historique = []
    for p in sorted(idx.get(("W1", "S1", "T", "PC", "_T"), {})):
        non_residents = encours_md_si_present(idx, "W1", p, ("T",))
        if non_residents is None:
            continue
        total = total_non_residents_plus_residents(idx, p)
        pct = pct_officiel(idx, "W1", "S1", p)
        if pct is None and total is not None:
            pct = round(100.0 * non_residents / total, 2)
        historique.append({
            "periode": p,
            "pct": pct,
            "md_non_residents": round(non_residents, 6),
            "md_total": None if total is None else round(total, 6),
        })
    invariants.cles_uniques(historique, "periode", "historique DET2 : un trimestre par ligne")
    invariants.part_egale_partie_sur_total(
        historique, part="pct", partie="md_non_residents", total="md_total",
        tolerance=TOLERANCE_PART_POINTS, nom="historique DET2 : part = encours étrangers ÷ encours total", identifiant="periode",
    )
    return historique


def main() -> None:
    rows = charger(SRC)
    idx = index_series(rows)
    periode = dernier_trimestre(idx)
    rec_res = val(idx, "W2", "S1", "T", "EUR", periode)
    maj = (rec_res or {}).get("updated") or ""
    maj_jour = maj[:10] if maj else ""

    # Total : pas de série maturité T pour W0 ; on somme court + long terme.
    total_md, series_total = encours_md(idx, "W0", "S1", periode, ("L", "S"))
    nonres_md, series_nr = encours_md(idx, "W1", "S1", periode, ("T",))
    res_md, series_res = encours_md(idx, "W2", "S1", periode, ("T",))

    invariants.somme_egale_total([nonres_md, res_md], total_md, 0.002, f"dernier trimestre {periode} : non-résidents + résidents = total W0")

    lignes = []
    series_doc = list(series_total)
    somme_groupes = 0.0
    for ident, libelle, area, secteurs, est_resident, definition in GROUPES:
        maturites = ("L", "S") if ident != "non_residents" else ("T",)
        md = 0.0
        pieces = []
        for sec in secteurs:
            part, ser = encours_md(idx, area, sec, periode, maturites)
            md += part
            pieces.extend(ser)
        pct = 100.0 * md / total_md
        lignes.append({
            "id": ident,
            "libelle": libelle,
            "resident": est_resident,
            "md": round(md, 6),
            "pct": round(pct, 4),
            "definition": definition,
            "secteurs": list(secteurs),
            "series": pieces,
        })
        series_doc.extend(pieces)
        somme_groupes += md

    invariants.somme_egale_total([l["md"] for l in lignes], total_md, 0.002, "groupes exclusifs : somme des encours = total")
    invariants.somme_egale_total([l["pct"] for l in lignes], 100.0, 0.05, "groupes exclusifs : somme des parts = 100 %")
    invariants.cles_uniques(lignes, "id", "groupes exclusifs : un groupe par ligne")
    invariants.part_egale_partie_sur_total(
        [dict(l, total_md=total_md) for l in lignes], part="pct", partie="md", total="total_md",
        tolerance=0.01, nom="groupes exclusifs : part = encours ÷ total", identifiant="id",
    )

    # Contrôle des pourcentages officiels résidents / non-résidents.
    pc_nr, pc_res = pct_officiel(idx, "W1", "S1", periode), pct_officiel(idx, "W2", "S1", periode)
    if pc_nr is not None and abs(pc_nr - 100.0 * nonres_md / total_md) > 0.05:
        raise SystemExit(f"Pourcentage officiel non-résidents {pc_nr} ≠ calculé {100.0 * nonres_md / total_md}")
    if pc_res is not None and abs(pc_res - 100.0 * res_md / total_md) > 0.05:
        raise SystemExit(f"Pourcentage officiel résidents {pc_res} ≠ calculé {100.0 * res_md / total_md}")
    if pc_nr is not None and pc_res is not None and abs(pc_nr + pc_res - 100) > 0.05:
        raise SystemExit(f"PC officiels {pc_nr}+{pc_res} ≠ 100")

    detail = []
    for sec, libelle in DETAIL:
        md, pieces = encours_md(idx, "W2", sec, periode, ("L", "S"))
        detail.append({
            "id": sec,
            "libelle": libelle,
            "md": round(md, 6),
            "pct": round(100.0 * md / total_md, 4),
            "series": pieces,
        })

    historique = historique_non_residents(idx)

    # Comparaison avec la dette de Maastricht (Eurostat), lue dans recap.json s'il est déjà produit.
    comparaison = None
    recap_path = R / "app/src/data/recap.json"
    if recap_path.is_file():
        recap = json.loads(recap_path.read_text(encoding="utf-8"))
        d = recap.get("dette") or {}
        if d.get("md") is not None:
            comparaison = {
                "perimetre": "Dette brute des administrations publiques au sens de Maastricht (État, Sécurité sociale, collectivités)",
                "periode": d.get("periode"),
                "md": d["md"],
                "pct_pib": d.get("pct_pib"),
                "source": d.get("source"),
                "source_url": d.get("source_url"),
                "ecart_md": round(d["md"] - total_md, 3),
            }

    def trimestre_fr(p: str) -> str:
        an, q = p.split("-Q")
        return f"{q}e trimestre {an}"

    out = {
        "meta": {
            "note": "Généré par data/dette/build_dette.py. Aucun chiffre saisi à la main.",
            "source": "Banque de France, Webstat, jeu de données DET2 « Détention par les résidents et les non-résidents »",
            "source_url": "https://webstat.banque-france.fr/fr/catalogue/det2/",
            "mentions_legales_url": "https://webstat.banque-france.fr/fr/mentions-legales/",
            "licence": "Données de la Banque de France, accès libre et gratuit sur Webstat ; réutilisation avec mention de la source (voir mentions légales du portail).",
            "fichier_brut": "data/dette/raw/Webstat_Export_fr_DET2.csv",
            "maj": maj_jour,
            "periode": periode,
            "periode_libelle": trimestre_fr(periode),
            "unite": "milliards d'euros, valeur de marché",
            "valuation": "Valeur de marché (attribut VALUATION=M du jeu DET2), distincte de la valeur faciale utilisée pour la dette de Maastricht.",
            "perimetre": "Titres négociables de l'État (secteur S13111 : administrations centrales, instruments F3). N'inclut pas les emprunts non négociables, ni la dette de la Sécurité sociale et des collectivités.",
            "unit_mult": 3,
            "sources_complementaires": [
                {
                    "id": "aft-ra-2025",
                    "titre": "Agence France Trésor, Rapport d'activité 2025",
                    "url": "https://www.vie-publique.fr/files/rapport/pdf/304185.pdf",
                    "page_officielle": "https://www.aft.gouv.fr/fr/rapports-activite",
                    "usage": "Exemples de catégories d'investisseurs (banques centrales, fonds souverains, gestionnaires d'actifs, banques, compagnies d'assurance, fonds de pension). L'AFT décrit l'ensemble des détenteurs, en France et à l'étranger, au 31 décembre 2025, pas le détail de la seule part non-résidente ni un chiffrage par type pour 2026-T2.",
                },
                {
                    "id": "bdf-titres-dette",
                    "titre": "Banque de France, Titres de dette financière",
                    "url": "https://www.banque-france.fr/fr/titres-de-dette-financiere",
                    "usage": "Le détail par catégorie de détenteurs porte sur la détention résidente. Le jeu DET2 ne ventile pas les non-résidents par pays ni par type.",
                },
            ],
        },
        "total_md": round(total_md, 6),
        "residents_md": round(res_md, 6),
        "residents_pct": round(100.0 * res_md / total_md, 4),
        "residents_pct_officiel": pc_res,
        "non_residents_md": round(nonres_md, 6),
        "non_residents_pct": round(100.0 * nonres_md / total_md, 4),
        "non_residents_pct_officiel": pc_nr,
        "lignes": lignes,
        "detail": detail,
        "historique_non_residents": historique,
        "comparaison_maastricht": comparaison,
    }

    dests = [R / "app/src/data/dette.json", R / "app/public/dette.json"]
    text = json.dumps(out, ensure_ascii=False, indent=1) + "\n"
    for dest in dests:
        dest.parent.mkdir(parents=True, exist_ok=True)
        dest.write_text(text, encoding="utf-8")
        print("écrit", dest)

    print(
        f"période {periode} | total {total_md:.3f} Md€ | non-résidents {nonres_md:.3f} Md€ "
        f"({pc_nr if pc_nr is not None else 100.0 * nonres_md / total_md:.2f} %) | "
        f"résidents {res_md:.3f} Md€ | groupes {somme_groupes:.3f} | MAJ {maj_jour}"
    )
    if comparaison:
        print(f"Maastricht {comparaison['periode']} : {comparaison['md']} Md€, écart {comparaison['ecart_md']} Md€")


if __name__ == "__main__":
    main()
