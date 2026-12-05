#!/usr/bin/env python3
"""Structure de la consommation des ménages 2025 (Insee, comptes nationaux, COICOP)
   × taux de TVA affecté → taux effectif de TVA par poste et global.
   Sortie : tools/tva_structure_sortie.json"""
import json, os, re
import openpyxl
HERE = os.path.dirname(__file__)
SRC = os.path.join(HERE, '..', 'sources', 'insee-conso-eff-fonction.xlsx')
wb = openpyxl.load_workbook(SRC, read_only=True, data_only=True)
ws = wb['MEURcour']
rows = list(ws.iter_rows(values_only=True))
hi = next(i for i, r in enumerate(rows[:8]) if any(str(c).strip() == '2025' for c in r if c is not None))
j = [k for k, c in enumerate(rows[hi]) if str(c).strip() == '2025'][0]
val, lab = {}, {}
for r in rows[hi+1:]:
    code = next((str(c) for c in r[:3] if c and str(c).startswith('CP')), None)
    if code and isinstance(r[j], (int, float)):
        val[code] = r[j]
        lab[code] = next((str(c) for c in r[:4] if c and not str(c).startswith('CP')), '').strip()

# Taux de TVA affecté (métropole) et justification. 'h' = hypothèse, à confirmer.
T = {
 'CP01':  (0.055, 'alimentation et boissons non alcoolisées : 5,5 % (alcool, confiseries à 20 % négligés)'),
 'CP021': (0.20, 'boissons alcoolisées : 20 %'),
 'CP023': (0.20, 'tabac : TVA 20 % sur le prix TTC (accise en plus)'),
 'CP024': (0.0, 'stupéfiants : pas de TVA (marché illégal)'),
 'CP03':  (0.20, 'habillement et chaussures : 20 %'),
 'CP041': (0.0, 'loyers effectivement payés : exonérés'),
 'CP042': (0.0, 'loyers imputés des propriétaires : fictifs, exonérés'),
 'CP0431':(0.20, 'fournitures pour travaux : 20 % (h)'),
 'CP0432':(0.10, 'services d’entretien/réparation du logement : 10 % (h, travaux dans logements de plus de 2 ans)'),
 'CP0441':(0.055, 'eau : 5,5 % (h)'),
 'CP0442':(0.10, 'ordures ménagères : 10 % si facturé avec TVA (h)'),
 'CP0443':(0.10, 'eaux usées : 10 % (h)'),
 'CP0444':(0.20, 'services divers liés au logement : 20 % (h)'),
 'CP045': (0.20, 'électricité, gaz, combustibles : 20 % depuis le 1er août 2025 (service-public A17529) ; accises en plus'),
 'CP05':  (0.20, 'meubles, articles de ménage : 20 %'),
 'CP061': (0.021, 'médicaments : 2,1 % remboursables, 10 % non remboursables → 2,1 % retenu (h)'),
 'CP062': (0.0, 'soins ambulatoires : exonérés'),
 'CP063': (0.0, 'soins hospitaliers : exonérés'),
 'CP064': (0.0, 'autres services de santé : exonérés (h)'),
 'CP071': (0.20, 'achats de véhicules : 20 %'),
 'CP0721':(0.20, 'pièces et accessoires : 20 %'),
 'CP0722':(0.20, 'carburants : 20 % (accise en plus)'),
 'CP0723':(0.20, 'entretien et réparation : 20 %'),
 'CP0724':(0.20, 'services divers véhicules (péages, parking, location, auto-écoles) : 20 % (h)'),
 'CP073': (0.10, 'transport de voyageurs : 10 %'),
 'CP074': (0.20, 'transport de marchandises : 20 % (h)'),
 'CP08':  (0.20, 'information et communication : 20 % (livres/presse à taux réduit négligés)'),
 'CP091': (0.20, 'biens durables récréatifs : 20 %'),
 'CP092': (0.20, 'autres biens récréatifs : 20 %'),
 'CP093': (0.20, 'jardinage, animaux : 20 % (h)'),
 'CP0947':(0.0, 'jeux de hasard : exonérés'),
 'CP095': (0.20, 'biens culturels : 20 % (h)'),
 'CP0961':(0.055, 'cinéma, spectacle vivant : 5,5 %'),
 'CP0962':(0.10, 'musées, monuments : 10 %'),
 'CP0963':(0.20, 'services photographiques : 20 % (h)'),
 'CP0969':(0.20, 'autres services culturels : 20 % (h)'),
 'CP0971':(0.055, 'livres : 5,5 %'),
 'CP0972':(0.021, 'journaux et périodiques : 2,1 %'),
 'CP0973':(0.20, 'imprimés divers : 20 % (h)'),
 'CP0974':(0.20, 'papeterie : 20 %'),
 'CP098': (0.20, 'forfaits touristiques : régime de la marge, taux effectif inconnu → 20 % (h)'),
 'CP10':  (0.0, 'enseignement : exonéré'),
 'CP11':  (0.10, 'restaurants et hébergement : 10 % (boissons alcoolisées 20 % négligées)'),
 'CP12':  (0.0, 'assurance et services financiers : exonérés (assurance : TSCA à la place)'),
 'CP131': (0.20, 'soins corporels : 20 %'),
 'CP132': (0.20, 'effets personnels : 20 %'),
 'CP133': (0.0, 'protection sociale (maisons de retraite, crèches…) : exonéré (h)'),
 'CP139': (0.20, 'autres services : 20 % (h)'),
}
# Regroupement en postes du simulateur
GROUP = {
 'CP01': 'alimentation', 'CP021': 'alcool', 'CP023': 'tabac', 'CP024': 'non_taxable',
 'CP041': 'logement_loyers', 'CP042': 'logement_loyers', 'CP0431': 'logement_entretien', 'CP0432': 'logement_entretien',
 'CP0441': 'logement_entretien', 'CP0442': 'logement_entretien', 'CP0443': 'logement_entretien', 'CP0444': 'logement_entretien',
 'CP045': 'energie_logement', 'CP0722': 'carburants', 'CP11': 'resto_hebergement', 'CP12': 'assurance_finance',
}
def rate(code):
    c = code
    while c:
        if c in T: return T[c]
        c = c[:-1]
    return None
def children(code):
    ch = sorted(c for c in val if c.startswith(code) and len(c) == len(code) + 1 and c[len(code):].isdigit())
    return ch if any(k.startswith(code) and k != code for k in T) else []
def split(code):
    """retourne liste (code_feuille, montant)"""
    if not children(code):
        return [(code, val[code])]
    out = []
    for ch in children(code):
        out += split(ch)
    return out

leaves = []
for top in ['CP%02d' % i for i in range(1, 14)]:
    if top in val:
        leaves += split(top)
postes = {}
tot = tva_tot = 0
for code, m in leaves:
    t, why = rate(code) or (0.20, 'défaut 20 %')
    g = GROUP.get(code, 'autres_biens_services')
    p = postes.setdefault(g, dict(montant_m=0, tva_m=0, detail=[]))
    tva = m * t / (1 + t)
    p['montant_m'] += m; p['tva_m'] += tva
    p['detail'].append(dict(code=code, libelle=lab.get(code, ''), montant_m=round(m, 1), taux=t, note=why))
    tot += m; tva_tot += tva
res = dict(source='Insee, comptes nationaux annuels base 2020, consommation effective des ménages par fonction, dépense des ménages, 2025 (provisoire), prix courants, M€',
           source_fichier='sources/insee-conso-eff-fonction.xlsx', postes={})
for g, p in postes.items():
    res['postes'][g] = dict(montant_md=round(p['montant_m']/1000, 2), part=round(p['montant_m']/tot, 4),
                            tva_md=round(p['tva_m']/1000, 2),
                            taux_effectif_tva_sur_ttc=round(p['tva_m']/p['montant_m'], 4), detail=p['detail'])
res['total_postes_md'] = round(tot/1000, 2)
res['tva_totale_md'] = round(tva_tot/1000, 2)
res['taux_effectif_global'] = round(tva_tot/tot, 4)
imp = val.get('CP042', 0)
res['hors_loyers_imputes'] = dict(total_md=round((tot-imp)/1000, 2), taux_effectif=round(tva_tot/(tot-imp), 4))
print(json.dumps(res, ensure_ascii=False, indent=1))
