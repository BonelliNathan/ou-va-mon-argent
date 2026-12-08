"""Tests hors-ligne de la page Députés : années HATVP, sièges vacants, API. python3 -m unittest tests.test_deputes"""
import io
import json
import sys
import unittest
import xml.etree.ElementTree as ET
import zipfile
from pathlib import Path

RACINE = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(RACINE / "data/deputes"))
sys.path.insert(0, str(RACINE / "api"))
import extra  # noqa: E402
import serve  # noqa: E402

ACTIVITE = """<items><description>Consultante</description>
<remuneration><brutNet>Net</brutNet><montant>
<montant><annee>2022</annee><montant>12 000</montant></montant>
<montant><annee>2021</annee><montant>24 000</montant></montant>
<montant><annee>2020</annee><montant>24 000</montant></montant>
</montant></remuneration><dateDebut>03/2021</dateDebut><dateFin>06/2022</dateFin></items>"""


def mandat(circo, debut, fin=None, cause=None):
    return {"typeOrgane": "ASSEMBLEE", "legislature": "17", "dateDebut": debut, "dateFin": fin,
            "election": {"lieu": {"departement": "Aube", "numDepartement": "10", "numCirco": str(circo), "regionType": "Métropolitain"}},
            "mandature": {"causeFin": cause}}


def acteur(uid, nom, *mandats):
    return {"acteur": {"uid": {"#text": uid}, "etatCivil": {"ident": {"civ": "Mme", "prenom": "Ada", "nom": nom}}, "mandats": {"mandat": list(mandats)}}}


class AnneesHatvp(unittest.TestCase):
    def test_toutes_les_annees_triees_avec_annee_partielle(self):
        annees, brut_net = extra._montants(ET.fromstring(ACTIVITE))
        self.assertEqual(annees, [[2020, 24000.0, 0], [2021, 24000.0, 1], [2022, 12000.0, 1]])
        self.assertEqual(brut_net, "Net")

    def test_dates_sans_mois_ne_signalent_rien(self):
        self.assertFalse(extra._annee_partielle("2021", "2021", "2022"))


class SiegesVacants(unittest.TestCase):
    def test_siege_vacant_apres_la_fin_du_dernier_mandat(self):
        z = io.BytesIO()
        with zipfile.ZipFile(z, "w") as f:
            f.writestr("json/acteur/PA1.json", json.dumps(acteur("PA1", "Ancienne", mandat(2, "2024-07-07", "2026-09-30", "Élection au Sénat"))))
            f.writestr("json/acteur/PA2.json", json.dumps(acteur("PA2", "Titulaire", mandat(1, "2024-07-07"))))
            f.writestr("json/acteur/PA3.json", json.dumps(acteur("PA3", "Remplaçante", mandat(3, "2024-07-07", "2025-01-01"), mandat(3, "2025-01-01"))))
        chemin = Path(self.id() + ".zip")
        chemin.write_bytes(z.getvalue())
        self.addCleanup(chemin.unlink)
        vacants = extra.lire_sieges_vacants(chemin, "2026-12-06")
        self.assertEqual([(v["nom"], v["c"], v["fin"], v["cause"]) for v in vacants], [("Ancienne", 2, "2026-09-30", "Élection au Sénat")])


class DonneesPubliees(unittest.TestCase):
    def test_api_rend_les_lignes_hatvp_et_les_vacants(self):
        _, _, rows, meta = serve.route("/deputes", {"q": "abadie"})
        self.assertTrue(rows and "ys" in json.dumps(rows[0]["ht"]))
        self.assertEqual(len(meta["vacants"]), 3)


if __name__ == "__main__":
    unittest.main()
