"""Cour des comptes / CRC — rapports (qualitatif).

Pas d'API ouverte stable testée ici. L'accueil et plusieurs PDF répondent parfois 200,
mais de nombreux liens profonds échouent en TLS depuis cette machine.
Action: documenter + essayer RSS / data.gouv; sinon voie manuelle.
"""
from __future__ import annotations
from .base import Report, http_get, now_iso
from .registry import register

CANDIDATES = [
    "https://www.ccomptes.fr/fr",
    "https://www.ccomptes.fr/rss.xml",
    "https://www.ccomptes.fr/fr/rss.xml",
    "https://www.data.gouv.fr/api/1/organizations/cour-des-comptes/datasets/?page_size=5",
]


@register("ccomptes")
def fetch(since: str | None = None) -> Report:
    errors = []
    for url in CANDIDATES:
        try:
            raw = http_get(url, timeout=30, retries=2)
            n = 1
            if "data.gouv.fr/api" in url and since:  # --since : jeux de la Cour modifiés depuis la date
                import json
                n = sum(1 for d in json.loads(raw).get("data", []) if (d.get("last_modified") or "") >= str(since))
            return Report("ccomptes", True, now_iso(), since=since, records=n, endpoint=url,
                          notes=f"Réponse {len(raw)} octets. Pas d'ingestion complète des rapports (PDF). Filtrer manuellement CRC/achats.")
        except Exception as e:
            errors.append(f"{url}: {e}")
    return Report("ccomptes", False, now_iso(), since=since, endpoint=CANDIDATES[0],
                  error=" | ".join(errors),
                  notes="Bloqué/TLS. Utiliser navigateur ou CADA pour rapports CRC ciblés. Voir docs/aides et challenge.")
