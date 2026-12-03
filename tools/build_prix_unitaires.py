#!/usr/bin/env python3
"""Construit data/prix_unitaires/comparatif_mobilier.json (+ app/public/prix-unitaires.json) :
chaise / table / bureau, prix HT normalisés, année, nature du prix, et indicateurs de NON-comparabilité.

Sources : data/prix_unitaires/bpu_mobilier_velizy.json (connecteur bpu_pilote) et releves_devis_communes.json (lecture manuelle).
Règles : HT = référence ; TTC = HT × 1,20 (TVA 20 %) calculé et marqué « calculé » quand la source ne le donne pas ;
aucune inflation appliquée (pas d'indice vérifié hors ligne) : les années ne sont PAS comparables entre elles.
"""
import json
from pathlib import Path

R = Path(__file__).resolve().parents[1]
V = json.loads((R / "data/prix_unitaires/bpu_mobilier_velizy.json").read_text(encoding="utf-8"))["delibérations"]
M = json.loads((R / "data/prix_unitaires/releves_devis_communes.json").read_text(encoding="utf-8"))
URL = {"2023-02-15/39": V[0]["url"], "2024-02-07/10": V[1]["url"], "2023-02-15/40": V[2]["url"]}
BY = {d["id"]: d["lignes"] for d in V}


def cat(p: str):
    p = p.lower()
    if p.startswith("chaise"): return "chaise"
    if p.startswith("table"): return "table"
    if p.startswith("bureau"): return "bureau"
    return None


rows = []


def add(**k):
    k["prix_ttc"] = k.get("prix_ttc") or round(k["prix_ht"] * 1.2, 2)
    k["ttc_origine"] = "source" if k.pop("ttc_source", False) else "calculé (TVA 20 %)"
    rows.append(k)


# Vélizy lot 2 : même ligne dans les trois états du bordereau (2021 initial, 2023, 2024)
for a, b in zip(BY["2023-02-15/39"], BY["2024-02-07/10"]):
    c = cat(a["produit"])
    if not c:
        continue
    desc = a["produit"] + (" (réf. 1)" if a["produit"] == "Chaise" and a["initial_ht"] == 24.5 else " (réf. 2)" if a["produit"] == "Chaise" else "")
    desc = desc.replace("Bureau de professeur", "Bureau de professeur (mobilier éducatif)")
    base = dict(acheteur="Ville de Vélizy-Villacoublay (78)", categorie=c, description=desc, type_prix="bordereau d'accord-cadre (BPU)",
                titulaire="MOBIDECOR", livraison="incluse (fourniture et livraison)", eco_contribution="non précisée", quantite_ref=None, retenu=True)
    add(**base, annee=2021, prix_ht=a["initial_ht"], source_url=URL["2023-02-15/39"], source_note="prix initial du marché 2020-38 (notifié 03/2021)")
    add(**base, annee=2023, prix_ht=a["revise_ht"], source_url=URL["2023-02-15/39"], source_note="avenant 2, +23,10 %")
    add(**base, annee=2024, prix_ht=b["revise_ht"], source_url=URL["2024-02-07/10"], source_note="avenant 3, +4,5 % ; hausse totale +28,66 % annoncée")
# Vélizy lot 6 (restauration), prix révisés 2023, éco-contribution incluse
for l in BY["2023-02-15/40"]:
    c = cat(l["produit"])
    if c:
        add(acheteur="Ville de Vélizy-Villacoublay (78)", categorie=c, description=l["produit"] + " (lot 6 restauration)", type_prix="bordereau d'accord-cadre (BPU)",
            titulaire="DPC", livraison="incluse (fourniture et livraison)", eco_contribution="incluse", quantite_ref=None, retenu=True,
            annee=2023, prix_ht=l["revise_ht"], source_url=URL["2023-02-15/40"], source_note="avenant 2, révision +14,9 à +15 %")
for r in M["releves"]:
    add(acheteur=r["acheteur"], categorie=r["categorie"], description=r["description"], type_prix=r["type_prix"], titulaire=r["fournisseur"],
        livraison=r["livraison"], eco_contribution=r["eco_contribution"], quantite_ref=r["quantite"], retenu=r["retenu"], annee=int(r["date_acte"][:4]),
        prix_ht=r["prix_ht"], prix_ttc=round(r["prix_ttc_total_lot"] / r["quantite"], 2), ttc_source=True, source_url=r["source_url"], source_note=r["note"])

for r in rows:
    f = []
    if "devis" in r["type_prix"]:
        f.append("devis d'achat ponctuel (≠ bordereau d'accord-cadre : quantités, remises et délais différents)")
    else:
        f.append("prix de bordereau, pas un prix payé (remises catalogue et quantités commandées inconnues)")
    if r["livraison"].startswith("non"):
        f.append("livraison non précisée")
    if r["eco_contribution"] == "non précisée":
        f.append("éco-contribution non précisée")
    f.append("gamme/taille non précisées" if r["description"] in ("Chaise (réf. 1)", "Chaise (réf. 2)") else "descriptif réduit")
    r["limites"] = f

groupes = {}
for c in ("chaise", "table", "bureau"):
    rs = [r for r in rows if r["categorie"] == c]
    par_annee = {}
    for r in rs:
        par_annee.setdefault(r["annee"], []).append(r)
    groupes[c] = {"lignes": len(rs), "acheteurs": sorted({r["acheteur"] for r in rs}),
                  "par_annee": {str(a): {"n": len(v), "acheteurs": len({x["acheteur"] for x in v}), "min_ht": min(x["prix_ht"] for x in v), "max_ht": max(x["prix_ht"] for x in v)}
                                for a, v in sorted(par_annee.items())},
                  "comparable": False}
out = {
    "meta": {"fiabilite": "vérifié (recopié ou extrait de PDF publics) ; très petit échantillon", "unites": "euros, HT sauf mention", "tva_hypothese_pct": 20,
             "avertissement": ("Premier comparatif, NON statistique : 2 acheteurs avec prix unitaires (Vélizy, Saint-Carreuc) et 1 panier sans prix unitaire (Luitré-Dompierre). "
                               "Aucun couple de lignes n'est réellement comparable (année, nature du prix, gamme, quantités). Ne pas en tirer de classement d'acheteurs."),
             "pas_comparable": ["années différentes (aucune indexation appliquée)", "bordereau d'accord-cadre vs devis d'achat ponctuel", "chaise éducatif/restauration/maternelle : gammes différentes",
                                "livraison et éco-contribution non homogènes", "bureau : un seul relevé (Vélizy, bureau de professeur)"]},
    "groupes": groupes, "lignes": rows, "paniers": M["paniers"], "sans_prix_unitaire_lus": M["sans_prix_unitaire_lus"],
}
text = json.dumps(out, ensure_ascii=False, indent=2)
(R / "data/prix_unitaires/comparatif_mobilier.json").write_text(text + "\n", encoding="utf-8")
(R / "app/public/prix-unitaires.json").write_text(text, encoding="utf-8")
print(len(rows), "lignes ;", {c: g["lignes"] for c, g in groupes.items()})
