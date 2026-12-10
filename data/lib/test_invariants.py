"""Tests du module d'invariants. Lancer : python3 -m unittest data/lib/test_invariants.py"""
import pathlib
import sys
import unittest

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1]))
from lib import invariants  # noqa: E402


class InvariantsTest(unittest.TestCase):
    def test_cles_uniques_accepte_des_cles_distinctes(self):
        invariants.cles_uniques([{"code": "a"}, {"code": "b"}], "code", "test")

    def test_cles_uniques_refuse_un_doublon(self):
        with self.assertRaises(invariants.InvariantViole):
            invariants.cles_uniques([{"code": "a"}, {"code": "a"}], "code", "test")

    def test_part_coherente_sur_chaque_ligne(self):
        lignes = [{"p": "2008-Q1", "pct": 59.68, "nr": 595.417, "tot": 997.682}]
        invariants.part_egale_partie_sur_total(lignes, part="pct", partie="nr", total="tot", tolerance=0.1, nom="test", identifiant="p")

    def test_part_refuse_un_total_faux_comme_w0_en_2008(self):
        lignes = [{"p": "2008-Q1", "pct": 59.68, "nr": 595.417, "tot": 802.693}]
        with self.assertRaises(invariants.InvariantViole):
            invariants.part_egale_partie_sur_total(lignes, part="pct", partie="nr", total="tot", tolerance=0.1, nom="test", identifiant="p")

    def test_part_ignore_un_total_masque(self):
        lignes = [{"p": "2008-Q1", "pct": 59.68, "nr": 595.417, "tot": None}]
        invariants.part_egale_partie_sur_total(lignes, part="pct", partie="nr", total="tot", tolerance=0.1, nom="test", identifiant="p")

    def test_somme_egale_total(self):
        invariants.somme_egale_total([60.0, 40.0], 100.0, 0.01, "test")
        with self.assertRaises(invariants.InvariantViole):
            invariants.somme_egale_total([60.0, 39.0], 100.0, 0.01, "test")

    def test_unite_de_comptage_explicite(self):
        self.assertEqual(invariants.unite_de_comptage("entites", "test"), "entites")
        for mauvaise in (None, "dispositifs", ""):
            with self.assertRaises(invariants.InvariantViole):
                invariants.unite_de_comptage(mauvaise, "test")


class TestToutesVraies(unittest.TestCase):
    def test_accepte_des_conditions_vraies(self):
        invariants.toutes_vraies([True, True], "ok")

    def test_refuse_une_condition_fausse(self):
        with self.assertRaises(invariants.InvariantViole):
            invariants.toutes_vraies([280 < 16395, 16395 < 3320], "dixièmes croissants", [280, 16395, 3320])


if __name__ == "__main__":
    unittest.main()
