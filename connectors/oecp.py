"""Observatoire économique de la commande publique (OECP).

Page DAJ: https://www.economie.gouv.fr/daj/observatoire-economique-commande-publique
Souvent 403 robots. Données économiques annuelles en PDF.
"""
from __future__ import annotations
from .base import Report, http_get, now_iso
from .registry import register

URL = "https://www.economie.gouv.fr/daj/observatoire-economique-commande-publique"


@register("oecp")
def fetch(since: str | None = None) -> Report:
    try:
        raw = http_get(URL, timeout=30)
        return Report("oecp", True, now_iso(), endpoint=URL, records=0,
                      notes=f"Page {len(raw)} o. Extraire les PDF OECP à la main.")
    except Exception as e:
        return Report("oecp", False, now_iso(), endpoint=URL, error=str(e),
                      notes="403/blocage fréquent. Téléchargement manuel des rapports OECP.")
