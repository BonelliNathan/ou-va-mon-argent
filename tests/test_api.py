"""Tests hors-ligne des routes de api/serve.py (données locales). python3 -m unittest tests.test_api"""
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "api"))
import serve  # noqa: E402


class ApiRoutes(unittest.TestCase):
    def test_health(self):
        s, p, rows, _ = serve.route("/health", {})
        self.assertEqual(s, 200)
        self.assertTrue(p["ok"])

    def test_communes_filtre_dep(self):
        s, _, rows, meta = serve.route("/communes", {"dep": "44"})
        self.assertEqual(s, 200)
        self.assertEqual(len(rows), 207)
        self.assertEqual(meta["schema"], "depenses-etat/normalized@1")

    def test_commune_nantes(self):
        s, p, _, _ = serve.route("/communes/44109", {})
        self.assertEqual(p["commune"]["commune"], "Nantes")

    def test_apd_israel_absent(self):
        s, _, rows, _ = serve.route("/apd/serie", {"code": "ISR"})
        self.assertEqual(rows, [])

    def test_apd_maghreb(self):
        s, _, rows, _ = serve.route("/apd/pays", {"region": "Maghreb"})
        self.assertEqual({r["code"] for r in rows}, {"MAR", "DZA", "TUN", "LBY", "MRT"})

    def test_decp_filtre_taux(self):
        s, _, rows, _ = serve.route("/decp/acheteurs", {"min_taux": "60", "min_n": "500"})
        self.assertTrue(all(r["taux_offre_unique_pct"] >= 60 and r["n_offres_connues"] >= 500 for r in rows))

    def test_inconnu(self):
        self.assertEqual(serve.route("/nope", {})[0], 404)


if __name__ == "__main__":
    unittest.main()
