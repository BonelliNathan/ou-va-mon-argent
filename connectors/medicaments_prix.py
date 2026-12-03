"""Base de données publique des médicaments (ANSM/HAS/CNAM) — prix unitaires publics des présentations remboursables.

Fichiers TSV (UTF-8 depuis 2024, latin-1 avant ; sans en-tête) : https://base-donnees-publique.medicaments.gouv.fr/telechargement
  CIS_bdpm.txt      : CIS, dénomination, forme, voies, statut AMM, …
  CIS_CIP_bdpm.txt  : CIS, CIP7, libellé présentation, statut, état commercialisation, date, CIP13,
                      agrément collectivités, taux de remboursement, prix (€), prix avec honoraires (€), honoraires (€), indications
C'est l'un des rares PRIX UNITAIRES publics de la dépense publique (base de remboursement Assurance maladie).
Ce n'est PAS le prix d'achat hospitalier (marchés, souvent occulté).
--since JJ/MM/AAAA non pertinent (fichier complet à chaque publication) : ignoré.
"""
from __future__ import annotations
import statistics

from .base import Report, http_get, now_iso, write_normalized, write_json, NORM, ROOT
from .registry import register

BASE = "https://base-donnees-publique.medicaments.gouv.fr/download/file/"


def _tsv(name: str) -> list[list[str]]:
    raw = http_get(BASE + name, timeout=120, retries=3, cache_ttl=86400)
    try:
        txt = raw.decode("utf-8")
    except UnicodeDecodeError:
        txt = raw.decode("latin-1")
    return [line.split("\t") for line in txt.splitlines() if line.strip()]


def _eur(s: str):
    s = (s or "").strip()
    if not s:
        return None
    # Formats observés : '24,34' et '1,466,29' (virgule des milliers ET décimale) → la dernière virgule est décimale.
    s = s.replace(" ", "").replace(".", "")
    if "," in s:
        ent, dec = s.rsplit(",", 1)
        s = ent.replace(",", "") + "." + dec
    try:
        return float(s)
    except ValueError:
        return None


@register("medicaments_prix")
def fetch(since: str | None = None) -> Report:
    try:
        cis = {r[0]: r[1].strip() for r in _tsv("CIS_bdpm.txt") if len(r) > 1}
        rows = []
        for r in _tsv("CIS_CIP_bdpm.txt"):
            if len(r) < 11:
                continue
            prix = _eur(r[9])
            if prix is None:
                continue
            rows.append({"cip13": r[6].strip(), "cis": r[0].strip(), "medicament": cis.get(r[0].strip(), "")[:160],
                         "presentation": r[2].strip()[:160], "commercialisation": r[4].strip(), "taux_remboursement": r[8].strip(),
                         "prix_eur": prix, "prix_avec_honoraires_eur": _eur(r[10]), "honoraires_eur": _eur(r[11]) if len(r) > 11 else None})
        rows.sort(key=lambda x: -x["prix_eur"])
        files = write_normalized(NORM / "sante" / "medicaments_prix", rows, source="Base de données publique des médicaments",
                                 url=BASE + "CIS_CIP_bdpm.txt", fiabilite="vérifié", unite="€ par boîte/présentation",
                                 note="Prix publics de remboursement (hors marchés hospitaliers). Tri décroissant.")
        prix = [r["prix_eur"] for r in rows]
        files.append(write_json(NORM / "sante" / "medicaments_prix_resume.json", {
            "meta": {"source": "BDPM", "fetched_at": now_iso(), "fiabilite": "vérifié"},
            "n_presentations_avec_prix": len(rows), "prix_median_eur": statistics.median(prix),
            "n_plus_de_1000_eur": sum(p > 1000 for p in prix), "n_plus_de_10000_eur": sum(p > 10000 for p in prix),
            "top10": rows[:10]}))
        return Report("medicaments_prix", True, now_iso(), since=since, files=[str(p.relative_to(ROOT)) for p in files],
                      records=len(rows), endpoint=BASE, notes=f"{len(rows)} présentations avec prix ; médiane {statistics.median(prix)} €.")
    except Exception as e:  # noqa: BLE001
        return Report("medicaments_prix", False, now_iso(), error=str(e), endpoint=BASE)
