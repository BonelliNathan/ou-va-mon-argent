#!/usr/bin/env python3
"""Construit app/public/offre-unique.json (et data/marches/offre_unique_app.json) depuis les fichiers DECP locaux."""
import json
from pathlib import Path
R = Path(__file__).resolve().parents[1]
ach = json.loads((R / "data/marches/decp_acheteurs_offre_unique_2025.json").read_text(encoding="utf-8"))
why = json.loads((R / "data/marches/decp_pourquoi_unique_2025.json").read_text(encoding="utf-8"))
det = {a["acheteur_id"]: a for a in why["acheteurs_fort_taux"]}
noms = {}
np_ = R / "data/marches/noms_siren_bulk.json"
if np_.exists():
    noms = {k: v["nom"] for k, v in json.loads(np_.read_text(encoding="utf-8"))["noms"].items()}
rob = {}
rp = R / "data/marches/decp_offre_unique_robuste_2025.json"
if rp.exists():
    rob = json.loads(rp.read_text(encoding="utf-8"))["acheteurs"]
rows = []
for r in ach["rows"]:
    d = det.get(r["acheteur_id"], {})
    rows.append({"id": r["acheteur_id"], "nom": r.get("nom") or d.get("nom") or noms.get(str(r["acheteur_id"])[:9]) or None, "n": r["n_marches"], "connus": r["n_offres_connues"],
                 "unique": r["n_offre_unique"], "taux": r["taux_offre_unique_pct"], "montant_eur": r["montant_declare_eur"],
                 "part_spmc": d.get("part_spmc_pct"), "taux_hors_spmc": d.get("taux_hors_spmc_pct"),
                 "taux_robuste": (rob.get(str(r["acheteur_id"])) or {}).get("taux_hors_ac_pct"), "n_robuste": (rob.get(str(r["acheteur_id"])) or {}).get("n_hors_ac"),
                 "centrale": (rob.get(str(r["acheteur_id"])) or {}).get("centrale"),
                 "procedure": d.get("procedure_dominante"), "cpv": [c["cpv_div"] for c in d.get("top_cpv_division_offre_unique", [])]})
out = {"meta": {"annee": ach["meta"]["annee"], "source": ach["meta"]["source"], "fiabilite": "vérifié (calcul local, offres connues)",
                "note": ach["meta"]["note"], "avertissement": "Un taux élevé n'est pas une preuve d'irrégularité : le motif n'est pas dans DECP."},
       "reference": {**why["reference_nationale"], "taux_robuste_national_pct": json.loads(rp.read_text(encoding="utf-8"))["meta"]["taux_national_hors_ac_hors_centrales_pct"] if rp.exists() else None, "definition_robuste": "marchés ≥ 40 000 €, hors sans concurrence, hors marchés subséquents (idaccordcadre renseigné) ; centrales d'achat exclues du classement et du taux national"}, "par_procedure": why["par_procedure"], "par_systeme_source": why.get("par_systeme_source", []),
       "acheteurs": rows}
s = json.dumps(out, ensure_ascii=False) + "\n"
(R / "data/marches/offre_unique_app.json").write_text(s, encoding="utf-8")
(R / "app/public/offre-unique.json").write_text(s, encoding="utf-8")
print(len(rows), "acheteurs ;", sum(1 for r in rows if not r["nom"]), "sans nom")
