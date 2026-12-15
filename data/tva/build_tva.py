#!/usr/bin/env python3
"""Recettes fiscales nettes de l'État en 2026, dont la TVA nette (app/src/data/tva.json).

Source : loi n° 2026-103 du 19 février 2026 de finances pour 2026, état A (article 147) « Voies et moyens », I. Budget général,
1. Recettes fiscales, lignes 11 à 18 (évaluation pour 2026, en euros). Texte relu dans data/simulateur/lfi2026-texte-adopte.html
(copie du texte adopté, empreinte sha256 écrite dans le JSON).
Invariants : la somme des lignes 11 à 18 égale les recettes fiscales nettes de l'article 147 (recap.json) ; les parts somment à 100 %.
Périmètre : la TVA « nette » de l'état A est celle qui reste au budget de l'État. La TVA totale (Insee, prélèvements.json) est plus grande.
Lancer : python3 data/tva/build_tva.py
"""
import hashlib, html, json, pathlib, re, sys

R = pathlib.Path(__file__).resolve().parents[2]
sys.path.insert(0, str(R / 'data'))
from lib import invariants  # noqa: E402

FICHIER = R / 'data/simulateur/lfi2026-texte-adopte.html'
brut = FICHIER.read_bytes()
texte = re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', ' ', brut.decode('utf-8', errors='ignore'))))
debut = texte.index('État A (Article 147 de la loi) Voies et moyens')
bloc = texte[debut:texte.index('2. Recettes non fiscales', debut)]

LIGNES = [
    ('11', 'Impôt net sur le revenu'),
    ('12', 'Autres impôts directs perçus par voie d’émission de rôles'),
    ('13', 'Impôt net sur les sociétés'),
    ('13 bis', 'Contribution sociale sur les bénéfices des sociétés'),
    ('13 ter', 'Contribution de la Caisse des dépôts et consignations représentative de l’impôt sur les sociétés'),
    ('13 quater', 'Impôt minimum mondial à 15 % - pilier 2'),
    ('14', 'Autres impôts directs et taxes assimilées'),
    ('15', 'Accises sur les énergies'),
    ('16', 'Taxe sur la valeur ajoutée nette'),
    ('17', 'Enregistrement, timbre, autres contributions et taxes indirectes'),
    ('18', 'Autres remboursements et dégrèvements d’impôts d’État'),
]
lignes = []
for code, libelle in LIGNES:
    m = re.search(r'(?:^| )' + re.escape(code) + r' ?\. ' + re.escape(libelle) + r' (-?\d{1,3}(?: \d{3}(?!\d))+)', bloc)
    assert m, f'ligne {code} introuvable'
    euros = int(m.group(1).replace(' ', ''))
    lignes.append({'code': code, 'libelle': libelle, 'meur': round(euros / 1e6, 1), 'euros': euros})

total_euros = sum(l['euros'] for l in lignes)
recap = json.loads((R / 'app/src/data/recap.json').read_text(encoding='utf-8'))
attendu = recap['etat_2026']['recettes_fiscales_nettes_meur']
invariants.toutes_vraies([abs(total_euros / 1e6 - attendu) < 1], 'lignes 11 à 18 = recettes fiscales nettes de l\'article 147', (total_euros / 1e6, attendu))
invariants.cles_uniques(lignes, 'code', 'lignes de l\'état A')
for l in lignes:
    l['part_pct'] = round(100.0 * l['euros'] / total_euros, 2)
invariants.somme_egale_total([l['part_pct'] for l in lignes], 100.0, 0.05, 'parts des lignes = 100 %')
tva = next(l for l in lignes if l['code'] == '16')
ir = next(l for l in lignes if l['code'] == '11')
for l in lignes:
    del l['euros']

out = {
    'meta': {'note': 'Généré par data/tva/build_tva.py. Aucun chiffre saisi à la main.', 'unite_de_comptage': 'entites', 'unite': 'millions d’euros'},
    'annee': 2026,
    'source': 'Loi n° 2026-103 du 19 février 2026 de finances pour 2026, état A (article 147), « Voies et moyens », budget général, recettes fiscales',
    'source_url': recap['etat_2026']['source_url'],
    'fichier': 'data/simulateur/lfi2026-texte-adopte.html',
    'sha256': hashlib.sha256(brut).hexdigest(),
    'total_recettes_fiscales_nettes_meur': round(total_euros / 1e6, 1),
    'tva_meur': tva['meur'], 'tva_part_pct': tva['part_pct'], 'ir_part_pct': ir['part_pct'],
    'lignes': lignes,
}
dest = R / 'app/src/data/tva.json'
dest.write_text(json.dumps(out, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
print('écrit', dest, out['total_recettes_fiscales_nettes_meur'], tva['meur'], tva['part_pct'], ir['part_pct'])
