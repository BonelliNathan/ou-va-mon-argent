"""API Recherche d'entreprises (SIRENE / annuaire).

Endpoint: https://recherche-entreprises.api.gouv.fr/search
Licence: Licence Ouverte
Limite: rate-limit (429 observé) — pacé à ~1 req/s, petits lots.
Usage: enrichir les SIRET titulaires DECP (raison sociale, tranche d'effectifs).
"""
from __future__ import annotations
import json, time, urllib.parse
from pathlib import Path
from .base import Report, http_get_json, write_json, stamp_dir, RAW, NORM, ROOT, now_iso
from .registry import register
from . import sirene_bulk

BASE = "https://recherche-entreprises.api.gouv.fr/search"


@register("sirene")
def fetch(since: str | None = None) -> Report:
    """Résout les SIRET listés dans data/marches/decp_echantillon_analyse.json (top titulaires)."""
    day = stamp_dir(RAW, "sirene")
    src = NORM / "marches" / "decp_echantillon_analyse.json"
    try:
        if not src.exists():
            return Report("sirene", False, now_iso(), since=since, error="Lancer d'abord le connecteur decp (fichier analyse manquant).", endpoint=BASE)
        data = json.loads(src.read_text(encoding="utf-8"))
        sirets = [x["siret"] for x in data.get("top_titulaires", [])[:12]]
        out = []
        prev_path = NORM / "marches" / "titulaires_sirene.json"
        prev = {}
        if since and prev_path.exists():  # --since : incrémental, on ne ré-interroge pas les SIRET déjà résolus
            prev = {x["siret"]: x for x in json.loads(prev_path.read_text(encoding="utf-8")).get("results", []) if x.get("ok")}
        bulk = sirene_bulk.names(sirets)  # voie en masse (Parquet local) : hors quota API
        for s in sirets:
            b = bulk.get(s[:9])
            if b and s not in prev:
                out.append({"siret": s, "siren": s[:9], "nom": b["nom"], "tranche_effectif": b["eff"], "nature_juridique": b["cj"], "ok": True, "via": "sirene_bulk"})
                continue
            if s in prev:
                out.append(prev[s])
                continue
            siren = s[:9]
            url = BASE + "?" + urllib.parse.urlencode({"q": siren, "page": 1, "per_page": 1})
            try:
                r = http_get_json(url, timeout=25, retries=3, backoff=3)
                hit = (r.get("results") or [None])[0]
                out.append({
                    "siret": s, "siren": siren,
                    "nom": (hit or {}).get("nom_complet"),
                    "tranche_effectif": (hit or {}).get("tranche_effectif_salarie"),
                    "nature_juridique": (hit or {}).get("nature_juridique"),
                    "ok": bool(hit),
                })
            except Exception as e:
                out.append({"siret": s, "siren": siren, "ok": False, "error": str(e)})
            
        p = write_json(day / "titulaires_resolus.json", {"fetched_at": now_iso(), "results": out})
        write_json(NORM / "marches" / "titulaires_sirene.json", {"meta": {"source": "API Recherche d'entreprises", "url": BASE,
                    "fetched_at": now_iso(), "fiabilite": "partiel", "note": "RBE (bénéficiaires effectifs) non ouvert librement."}, "results": out})
        ok = sum(1 for x in out if x.get("ok"))
        return Report("sirene", ok > 0, now_iso(), since=since, files=[str(p.relative_to(ROOT))], records=ok,
                      endpoint=BASE, notes=f"{ok}/{len(out)} résolus", error=None if ok else "Aucun SIREN résolu (rate limit?)")
    except Exception as e:
        return Report("sirene", False, now_iso(), error=str(e), endpoint=BASE)
