"""UGAP — centrale d'achat publique (catalogue).

Site: https://www.ugap.fr/
Pas d'API catalogue ouverte trouvée. TLS a échoué depuis la machine (eof).
Les prix catalogue ne sont pas en open data; comparaison via questions parlementaires / OECP.
"""
from __future__ import annotations
from .base import Report, http_get, now_iso
from .registry import register

URL = "https://www.ugap.fr/"


@register("ugap")
def fetch(since: str | None = None) -> Report:
    try:
        raw = http_get(URL, timeout=30)
        return Report("ugap", True, now_iso(), records=0, endpoint=URL,
                      notes=f"Site joignable ({len(raw)} o) mais pas d'API catalogue. Prix unitaires non ouverts.")
    except Exception as e:
        return Report("ugap", False, now_iso(), endpoint=URL, error=str(e),
                      notes="Catalogue UGAP non téléchargeable automatiquement. Cadre prix: voir AN QE 11531 (panier -29%).")
