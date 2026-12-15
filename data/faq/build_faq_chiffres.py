#!/usr/bin/env python3
"""Chiffres des réponses de la page « Questions fréquentes » (app/src/data/faq-chiffres.json).

Aucun chiffre n'est saisi à la main : tout est lu dans les JSON déjà générés et sourcés, puis recalculé.
Les réponses de app/content/questions-frequentes.md y puisent par marqueurs {{section.clé}} (app/src/lib/faqChiffres.ts).
Invariants : les fonctions COFOG somment au total des dépenses publiques, les cinq bénéficiaires des prélèvements au total des
prélèvements, et la dette par habitant se recalcule à partir de la dette et de la population publiées.
Lancer : python3 data/faq/build_faq_chiffres.py
"""
import json, pathlib, re, sys

R = pathlib.Path(__file__).resolve().parents[2]
sys.path.insert(0, str(R / 'data'))
from lib import invariants  # noqa: E402

def charger(chemin):
    return json.loads((R / chemin).read_text(encoding='utf-8'))

prel = charger('app/src/data/prelevements.json')
recap = charger('app/src/data/recap.json')
niches = charger('app/src/data/niches.json')
retraites = charger('app/src/data/retraites.json')
deputes = charger('app/src/data/deputes.json')
sim = charger('app/public/simulateur.json')

pct = lambda partie, total: round(100.0 * partie / total, 2)

# Prélèvements obligatoires : qui les reçoit, et de quoi sont-ils faits (Insee 3.216 et 3.217).
benef = {l['code']: l for l in prel['par_beneficiaire']['lignes']}
poste = {l['code']: l for l in prel['par_poste']['lignes']}
invariants.somme_egale_total([l['md'] for l in benef.values()], prel['total_md'], 0.01, 'bénéficiaires des prélèvements = total')
for l in benef.values():
    invariants.toutes_vraies([abs(l['part_pct'] - pct(l['md'], prel['total_md'])) < 0.01], 'part bénéficiaire = montant ÷ total', l['code'])
ss = prel['par_beneficiaire']['detail_securite_sociale']
invariants.somme_egale_total([ss['impots_md'], ss['cotisations_sociales_md']], benef['S1314']['md'], 0.01, 'recettes de la Sécurité sociale = impôts + cotisations')
prelevements = {
    'annee': prel['annee'], 'statut': prel['statut'], 'total_md': prel['total_md_arrondi'], 'pct_pib': prel['pct_pib_arrondi'],
    'source': prel['source'], 'source_url': prel['source_url'],
    'pct_securite_sociale': benef['S1314']['part_pct'], 'pct_etat': benef['S13111']['part_pct'],
    'pct_collectivites': benef['S1313']['part_pct'],
    'pct_autres': round(benef['S13112']['part_pct'] + benef['S212']['part_pct'], 2),
    'pct_tva': poste['tva']['part_pct'], 'pct_tva_recettes_etat': charger('app/src/data/tva.json')['tva_part_pct'], 'pct_ir': poste['ir']['part_pct'], 'pct_csg': poste['csg']['part_pct'],
    'pct_cotisations': poste['cotisations_sociales']['part_pct'],
    'tva_md': poste['tva']['md'], 'ir_md': poste['ir']['md'],
    'secu_recettes_md': benef['S1314']['md'],
    'secu_pct_cotisations': pct(ss['cotisations_sociales_md'], benef['S1314']['md']),
    'secu_pct_impots': pct(ss['impots_md'], benef['S1314']['md']),
}

# Dépense publique 2025 par fonction (COFOG) et par secteur (Insee 3.307).
dp = sim['depense_publique']
invariants.somme_egale_total([f['md'] for f in dp['fonctions']], dp['total_md'], 0.01, 'fonctions COFOG = total des dépenses publiques')
invariants.somme_egale_total([s['md'] for s in dp['secteurs']], dp['total_md'], 0.01, 'secteurs = total des dépenses publiques')
fonc = {f['code']: f for f in dp['fonctions']}
secteur = {s['code']: s for s in dp['secteurs']}
depense_publique = {
    'annee': dp['annee'], 'total_md': dp['total_md'], 'source': dp['source'], 'source_url': dp['source_url'],
    'pct_protection_sociale': pct(fonc['GF10']['md'], dp['total_md']), 'pct_sante': pct(fonc['GF07']['md'], dp['total_md']),
    'pct_enseignement': pct(fonc['GF09']['md'], dp['total_md']), 'pct_defense': pct(fonc['GF02']['md'], dp['total_md']),
    'pct_affaires_economiques': pct(fonc['GF04']['md'], dp['total_md']),
    'pct_services_generaux': pct(fonc['GF01']['md'], dp['total_md']),
    'pct_ordre_securite': pct(fonc['GF03']['md'], dp['total_md']),
    'securite_sociale_md': secteur['S1314']['md'], 'pct_securite_sociale': pct(secteur['S1314']['md'], dp['total_md']),
}

# Budget de l'État 2026 : part des dépenses couverte par les recettes, déficit à emprunter (loi de finances, art. 147).
e = recap['etat_2026']
invariants.toutes_vraies([e['recettes_nettes_meur'] - e['depenses_meur'] == e['solde_budget_general_meur']], 'recettes − dépenses = solde du budget général')
etat = {
    'annee': re.search(r'finances pour (\d{4})', e['source']).group(1),
    'depenses_md': round(e['depenses_meur'] / 1000, 1), 'recettes_md': round(e['recettes_nettes_meur'] / 1000, 1),
    'pct_couvert_par_recettes': pct(e['recettes_nettes_meur'], e['depenses_meur']),
    'deficit_a_financer_md': e['deficit_a_financer_md'], 'source': e['source'], 'source_url': e['source_url'],
}

# Dette et dette par habitant : dette Eurostat ÷ population Insee au 1er janvier.
d = recap['dette']
pop = sim['population']
dette = {
    'periode': d['periode'], 'md': d['md'], 'pct_pib': d['pct_pib'], 'source': d['source'], 'source_url': d['source_url'],
    'population': pop['valeur'], 'population_date': pop['date'], 'population_statut': pop['statut'],
    'population_source': pop['source'], 'population_source_url': pop['source_url'],
    'par_habitant_eur': round(d['md'] * 1e9 / pop['valeur']),
}
invariants.toutes_vraies([30000 < dette['par_habitant_eur'] < 80000], 'dette par habitant : ordre de grandeur crédible', dette['par_habitant_eur'])

# Retraites (COR), niches (Budget vert PLF 2026), députés (Assemblée nationale, fiche n° 7).
p = retraites['poids']
ret = {'annee': p['annee'], 'depenses_md': p['depenses_md'], 'pct_pib': p['pct_pib'], 'pct_depenses_publiques': p['pct_depenses_publiques'],
       'source': p['source'], 'source_url': p['source_url']}
nic = {'annee': re.search(r'\d{4}', niches['meta']['annee']).group(0), 'total_md': round(niches['total_meur'] / 1000, 1),
       'pct_12_premieres': niches['part_des_12_premieres_pct'], 'n_top': len(niches['top']), 'source': niches['meta']['source'], 'source_url': niches['meta']['source_url']}
R_ = deputes['remuneration']
fiche = next(s for s in deputes['meta']['sources'] if 'fiche de synthèse n° 7' in s['nom'])
dep = {
    'annee': re.search(r'\d{4}', fiche['nom']).group(0), 'brut_mensuel': R_['brut_mensuel'], 'net_mensuel': R_['net_mensuel'],
    'brut_annuel': round(R_['brut_mensuel'] * 12, 2), 'dfp_mensuelle_metropole': R_['dfp_mensuelle']['metropole'],
    'credit_collaborateurs_mensuel': R_['credit_collaborateurs_mensuel'], 'collaborateurs_max': R_['collaborateurs_max'],
    'source': fiche['nom'], 'source_url': fiche['url'],
}
invariants.toutes_vraies([abs(R_['brut_mensuel'] - (R_['indemnite_base'] + R_['indemnite_residence'] + R_['indemnite_fonction'])) < 0.01], 'brut = base + résidence + fonction')

out = {
    'meta': {'note': 'Généré par data/faq/build_faq_chiffres.py à partir des JSON du site. Aucun chiffre saisi à la main.', 'unite_de_comptage': 'entites'},
    'prelevements': prelevements, 'depense_publique': depense_publique, 'etat': etat, 'dette': dette,
    'retraites': ret, 'niches': nic, 'deputes': dep,
}
dest = R / 'app/src/data/faq-chiffres.json'
dest.write_text(json.dumps(out, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
print('écrit', dest)
