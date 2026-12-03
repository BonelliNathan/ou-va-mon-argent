"""Contrôles de cohérence du pilote BPU : prix révisé ≈ prix initial × (1 + taux), chaîne d'avenants = +28,66 % annoncé par la ville."""
import json
import unittest
from pathlib import Path

D = json.loads((Path(__file__).resolve().parents[1] / "data/prix_unitaires/bpu_mobilier_velizy.json").read_text(encoding="utf-8"))["delibérations"]
BY = {d["id"]: d["lignes"] for d in D}


class T(unittest.TestCase):
    def test_taux(self):
        for d in ("2023-02-15/39", "2023-02-15/40"):
            for l in BY[d]:
                self.assertAlmostEqual(l["revise_ht"] / l["initial_ht"] - 1, l["taux_pct"] / 100, delta=0.002, msg=l)

    def test_avenant3_4_5_pct(self):
        for l in BY["2024-02-07/10"]:
            self.assertAlmostEqual(l["revise_ht"] / l["precedent_ht"] - 1, 0.045, delta=0.001, msg=l)

    def test_chaine_28_66(self):
        a, b = BY["2023-02-15/39"], BY["2024-02-07/10"]
        for x, y in zip(a, b):
            self.assertEqual(x["produit"], y["produit"])
            self.assertAlmostEqual(y["revise_ht"] / x["initial_ht"] - 1, 0.2866, delta=0.001, msg=x)


if __name__ == "__main__":
    unittest.main()


class TestComparatif(unittest.TestCase):
    D = json.loads((Path(__file__).resolve().parents[1] / "data/prix_unitaires/comparatif_mobilier.json").read_text(encoding="utf-8"))

    def test_ttc_coherent(self):
        for r in self.D["lignes"]:
            self.assertGreaterEqual(r["prix_ttc"], r["prix_ht"], r)
            self.assertAlmostEqual(r["prix_ttc"] / r["prix_ht"], 1.2, delta=0.01, msg=r)

    def test_aucun_groupe_marque_comparable(self):
        self.assertTrue(all(not g["comparable"] for g in self.D["groupes"].values()))

    def test_panier_luitre(self):
        o = self.D["paniers"][0]["offres_total_ht"]
        self.assertEqual(min(o, key=o.get), "MENON BURO")
        self.assertAlmostEqual(max(o.values()) / min(o.values()), 1.58, delta=0.01)
