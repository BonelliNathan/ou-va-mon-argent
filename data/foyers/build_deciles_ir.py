"""Impôt sur le revenu net moyen par dixième de foyers (revenus 2024), pour la phrase « plus qu'environ X % des foyers ».

Source : DGFiP Statistiques n° 41 (novembre 2025), classeur dgfip_stat_41.xlsx, onglet « Tableau 4 »,
colonne D (IR net moyen après réductions et crédits d'impôt), lignes 5 à 14 (dix dixièmes de RFR par part).
Copie locale : data/foyers/dgfip_stat_41.xlsx (empreinte SHA-256 écrite dans le JSON). Aucun chiffre saisi à la main.
"""
import hashlib, json, pathlib, sys

import openpyxl

R = pathlib.Path(__file__).resolve().parents[2]
sys.path.insert(0, str(R / 'data'))
from lib.invariants import toutes_vraies  # noqa: E402

XLSX = R / 'data/foyers/dgfip_stat_41.xlsx'
OUT = R / 'app/src/data/deciles-ir.json'
URL = ('https://www.impots.gouv.fr/sites/default/files/media/9_statistiques/0_etudes_et_stats/0_publications/'
       'dgfip_statistiques/2025/num41_11/dgfip_stat_41.xlsx')
ONGLET, COL, LIGNES = 'Tableau 4', 'D', range(5, 15)


def lire_moyennes(ws):
    return [{'dixieme': i + 1, 'libelle': ws[f'B{l}'].value.split()[0], 'ir_net_moyen': round(ws[f'{COL}{l}'].value, 2)}
            for i, l in enumerate(LIGNES)]


def controler(ws, deciles):
    titre = ws['B1'].value or ''
    toutes_vraies(['revenus 2024' in titre and 'décile de RFR par part' in titre], 'titre du tableau 4', titre)
    toutes_vraies([len(deciles) == 10], 'dix dixièmes', len(deciles))
    toutes_vraies([ws['B14'].value.startswith('dernier')], 'dernière ligne = dernier dixième', ws['B14'].value)
    imposes = [d['ir_net_moyen'] for d in deciles[5:]]
    toutes_vraies([a < b for a, b in zip(imposes, imposes[1:])], 'impôt moyen croissant du 6e au 10e dixième', imposes)
    toutes_vraies([d['ir_net_moyen'] < 0 for d in deciles[:5]], '1er au 5e dixième remboursés en moyenne', deciles[:5])
    toutes_vraies([10_000 < deciles[-1]['ir_net_moyen'] < 30_000], 'dernier dixième entre 10 000 et 30 000 €', deciles[-1])


def main():
    ws = openpyxl.load_workbook(XLSX, data_only=True)[ONGLET]
    deciles = lire_moyennes(ws)
    controler(ws, deciles)
    OUT.write_text(json.dumps({
        'meta': {'source': 'DGFiP Statistiques n° 41, novembre 2025', 'url': URL, 'onglet': ONGLET,
                 'cellules': f'{COL}{LIGNES[0]}:{COL}{LIGNES[-1]}', 'annee_revenus': 2024, 'unite': '€ par foyer',
                 'champ': 'ensemble des foyers fiscaux déclarant l’IR, classés par revenu fiscal de référence par part',
                 'sha256': hashlib.sha256(XLSX.read_bytes()).hexdigest()},
        'dixiemes': deciles}, ensure_ascii=False, indent=1) + '\n')
    print(OUT.relative_to(R), [d['ir_net_moyen'] for d in deciles])


if __name__ == '__main__':
    main()
