"""PILOTE de scraping (dernier recours, accord de Nathan t160u) : prix unitaires de mobilier lus dans des délibérations PUBLIQUES.

Pourquoi : DECP ne publie pas les prix unitaires (46,4 % des marchés sont « Unitaire » sans bordereau). Quelques communes joignent le BPU
(ou ses révisions) à leurs délibérations de conseil municipal ; ces PDF sont publics, sans connexion ni captcha.
Garde-fous : robots.txt vérifié avant chaque hôte (urllib.robotparser), User-Agent honnête (DEFAULT_UA), 3 s entre deux requêtes
(limits.json), cache disque, 3 PDF seulement, aucun contournement. Source citée dans les données. Pas de diffusion commerciale
(mentions légales de velizy-villacoublay.fr : usage personnel, associatif ou professionnel, source indiquée).
Extraction : pdftotext -layout, lignes « Produit  prix initial  prix révisé  taux % ».
"""
from __future__ import annotations
import re
import subprocess
import urllib.parse
import urllib.robotparser

from .base import Report, http_get, now_iso, write_json, NORM, ROOT, DEFAULT_UA, RAW
from .registry import register

BASE = "https://www.velizy-villacoublay.fr/uploads/media/default/"
DOCS = [
    {"id": "2023-02-15/39", "url": BASE + "0001/15/8066721ffffbd3c451ed4ab0e49559f54a10b47e.pdf", "date": "2023-02-15",
     "objet": "Marché 2020-38, lot 2 mobilier éducatif (MOBIDECOR), avenant n° 2", "colonnes": ("initial_ht", "revise_ht", "taux_pct")},
    {"id": "2024-02-07/10", "url": BASE + "0001/17/f271b6b2ef105306c70b7f4f61c34fafd61ecff4.pdf", "date": "2024-02-07",
     "objet": "Marché 2020-38, lot 2 mobilier éducatif (MOBIDECOR), avenant n° 3", "colonnes": ("precedent_ht", "revise_ht")},
    {"id": "2023-02-15/40", "url": BASE + "0001/15/b50a59b6d6cdc277a51c78aad0c63cb17047f98e.pdf", "date": "2023-02-15",
     "objet": "Marché 2020-38, lot 6 mobilier de restauration des écoles (DPC), avenant n° 2", "colonnes": ("initial_ht", "revise_ht", "taux_pct")},
]
NUM = r"(\d{1,3}(?: \d{3})*,\d{2}) ?€"
RE_LINE = re.compile(r"^\s*(?P<p>[A-ZÉa-zé][^€]{2,80}?)\s{2,}" + NUM + r"\s+" + NUM + r"(?:\s+(\d{1,2},\d{2}) ?%)?\s*$")
RE_PRICES_ONLY = re.compile(r"^\s{5,}" + NUM + r"\s+" + NUM + r"(?:\s+(\d{1,2},\d{2}) ?%)?\s*$")


def _fr(x: str) -> float:
    return float(x.replace(" ", "").replace(",", "."))


def allowed(url: str) -> bool:
    u = urllib.parse.urlparse(url)
    rp = urllib.robotparser.RobotFileParser(f"{u.scheme}://{u.netloc}/robots.txt")
    rp.read()
    return rp.can_fetch(DEFAULT_UA, url)


def parse(text: str, cols: tuple) -> list[dict]:
    """Deux dispositions produites par pdftotext -layout : produit et prix sur la même ligne, ou produit coupé sur la ligne
    d'avant (et éventuellement d'après) la ligne de prix."""
    lines = text.splitlines()
    rows = []
    for i, ln in enumerate(lines):
        m = RE_LINE.match(ln)
        if m:
            g = m.groups()
            prod = g[0].strip()
        else:
            m = RE_PRICES_ONLY.match(ln)
            if not m or i == 0:
                continue
            g = (None,) + m.groups()
            prev = lines[i - 1].strip()
            nxt = lines[i + 1].strip() if i + 1 < len(lines) else ""
            prod = prev + (" " + nxt if nxt and "€" not in nxt and nxt[0].islower() else "")
        vals = [_fr(g[1]), _fr(g[2])] + ([_fr(g[3])] if g[3] else [])
        rows.append({"produit": re.sub(r"\s+", " ", prod), **dict(zip(cols, vals))})
    return rows


@register("bpu_pilote")
def fetch(since: str | None = None) -> Report:
    out, files = [], []
    try:
        for d in DOCS:
            if not allowed(d["url"]):
                raise RuntimeError(f"robots.txt interdit {d['url']}")
            pdf = http_get(d["url"], timeout=90, cache_ttl=30 * 86400)
            tmp = RAW / "_scrape_cache" / (d["id"].replace("/", "_") + ".pdf")
            tmp.parent.mkdir(parents=True, exist_ok=True)
            tmp.write_bytes(pdf)
            txt = subprocess.run(["pdftotext", "-layout", str(tmp), "-"], capture_output=True, text=True, check=True).stdout
            lignes = parse(txt, d["colonnes"])
            out.append({k: v for k, v in d.items() if k != "colonnes"} | {"lignes": lignes})
        res = {"meta": {"fetched_at": now_iso(), "fiabilite": "vérifié (lu dans le PDF source ; contrôles de cohérence dans les tests)",
                        "methode": "pilote de scraping, 3 PDF publics, robots.txt vérifié, 3 s entre requêtes, cache",
                        "acheteur": "Ville de Vélizy-Villacoublay (SIREN 217 800 624 à vérifier dans SIRENE)",
                        "limites": "une commune, un titulaire par lot ; désignations réduites (« Chaise » deux fois : références non précisées) ; prix HT"},
               "delibérations": out}
        p = write_json(ROOT / "data" / "prix_unitaires" / "bpu_mobilier_velizy.json", res)
        return Report("bpu_pilote", True, now_iso(), records=sum(len(o["lignes"]) for o in out), files=[str(p.relative_to(ROOT))])
    except Exception as e:  # noqa: BLE001
        return Report("bpu_pilote", False, now_iso(), error=str(e))
