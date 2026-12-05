"""Ajoute `canaux_2024` à data/aide-app.json (et app/public/aide-app.json) depuis les CSV OCDE déjà téléchargés.
Aucune valeur saisie à la main : tout vient de data/raw/dac1_5y.csv (DAC1, décaissements nets, USD courants) et
data/raw/dac2a_{201,204,205}.csv (DAC2A, receveur DPGC = pays en développement, bilatéral).
usage : python3 tools/export_aide_canaux.py"""
import csv, json, pathlib
RACINE = pathlib.Path(__file__).resolve().parents[1]
RAW = RACINE / 'data/raw'
AN = '2024'

def dac1(mesure):
    v = [float(r['OBS_VALUE']) for r in csv.DictReader(open(RAW / 'dac1_5y.csv'))
         if r['TIME_PERIOD'] == AN and r['FLOW_TYPE'] == '1140' and r['MEASURE'] == mesure and r['SECTOR'] == '_Z' and r['UNIT_MEASURE'] == 'USD' and r['PRICE_BASE'] == 'V']
    assert len(v) == 1, (mesure, v)
    return round(v[0], 2)

def dac2a(mesure, receveur='DPGC'):
    v = [float(r['OBS_VALUE']) for r in csv.DictReader(open(RAW / f'dac2a_{mesure}.csv'))
         if r['TIME_PERIOD'] == AN and r['RECIPIENT'] == receveur and r['PRICE_BASE'] == 'V']
    assert len(v) == 1, (mesure, v)
    return round(v[0], 2)

c = {
    'annee': AN, 'unite': 'millions de dollars US courants',
    'total': dac1('1010'), 'bilateral': dac1('1015'), 'multilateral': dac1('2000'),
    'ue_institutions': dac1('2102'),
    'bilateral_dons': dac2a('201'), 'bilateral_prets_bruts': dac2a('204'),
    'bilateral_remboursements': dac2a('205'), 'bilateral_recouvrements_dons': dac1('1900'),
    'en_france_etudiants': dac1('1500'), 'en_france_refugies_et_autres': dac1('1800'), 'en_france_administration': dac1('1700'),
    'source': 'OCDE, DAC1 (mesures 1010, 1015, 2000, 2102, 1500, 1800, 1700, 1900) et DAC2A (mesures 201, 204, 205, receveur DPGC)',
    'source_url': 'https://sdmx.oecd.org/public/rest/data/OECD.DCD.FSD,DSD_DAC1@DF_DAC1,1.8/FRA.',
}
# Contrôles de cohérence : les pièces s'additionnent aux totaux publiés (à 0,1 M$ près).
assert abs(c['total'] - c['bilateral'] - c['multilateral']) < 0.1
assert abs(c['bilateral_dons'] + c['bilateral_prets_bruts'] + c['bilateral_remboursements'] + c['bilateral_recouvrements_dons'] - c['bilateral']) < 0.1, c
for p in (RACINE / 'data/aide-app.json', RACINE / 'app/public/aide-app.json'):
    d = json.load(open(p)); d['canaux_2024'] = c
    json.dump(d, open(p, 'w'), ensure_ascii=False, indent=1)
print(json.dumps(c, ensure_ascii=False, indent=1))
