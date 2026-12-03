"""DECP — données essentielles de la commande publique (fichiers consolidés DINUM).

Page: https://www.data.gouv.fr/datasets/donnees-essentielles-de-la-commande-publique-fichiers-consolides
Téléchargement: static.data.gouv.fr (JSON mensuel / annuel). Pas d'API filtrable gratuite officielle.
Stats complémentaires (Colmo, Licence Ouverte): statistiques-marches.json
Limites: montant = valeur du marché/accord-cadre, PAS prix unitaire; multi-titulaires.
Mise à jour: fichiers mensuels / annuels (vu 1er déc. 2026).
"""
from __future__ import annotations
import json
from collections import Counter, defaultdict
from .base import Report, http_get, http_get_json, write_json, stamp_dir, RAW, NORM, ROOT, now_iso
from .registry import register

DATASET = "https://www.data.gouv.fr/api/1/datasets/donnees-essentielles-de-la-commande-publique-fichiers-consolides/"
STATS_FALLBACK = None  # resolved from tabular dataset


@register("decp")
def fetch(since: str | None = None) -> Report:
    """Télécharge le dernier fichier mensuel (ou celui de since=YYYY-MM) + stats + analyse locale."""
    day = stamp_dir(RAW, "decp")
    files: list[str] = []
    try:
        meta = http_get_json(DATASET, timeout=60)
        resources = meta.get("resources") or []
        # Prefer monthly file matching since, else latest monthly decp-YYYY-MM.json
        monthly = [r for r in resources if (r.get("title") or "").startswith("decp-") and len((r.get("title") or "").replace(".json","")) == 12]
        monthly.sort(key=lambda r: r.get("last_modified") or "", reverse=True)
        chosen = None
        if since and len(since) >= 7:
            tag = since[:7]
            for r in monthly:
                if tag in (r.get("title") or "") or tag in (r.get("url") or ""):
                    chosen = r
                    break
        if not chosen and monthly:
            chosen = monthly[0]
        if not chosen:
            return Report("decp", False, now_iso(), since=since, error="Aucun fichier mensuel trouvé dans le jeu consolidé", endpoint=DATASET)

        url = chosen["url"]
        fname = chosen.get("title") or "decp-month.json"
        # Réutilise un fichier déjà présent dans data/raw/decp/ (évite 50–200 Mo à chaque run)
        cached = list((RAW / "decp").glob(fname)) + list((RAW / "decp").glob("decp-2026-12.json"))
        path = day / fname
        if cached and cached[0].stat().st_size > 1_000_000:
            raw = cached[0].read_bytes()
            path.write_bytes(raw)
            url = url + f" (cache local {cached[0]})"
        else:
            raw = http_get(url, timeout=300)
            path.write_bytes(raw)
        files.append(str(path.relative_to(ROOT)))

        data = json.loads(raw.decode("utf-8"))
        marches = (data.get("marches") or {}).get("marche") or []
        analysis = _analyse(marches, source_url=url, fname=fname)
        pa = write_json(day / "analyse.json", analysis)
        files.append(str(pa.relative_to(ROOT)))
        pn = write_json(NORM / "marches" / "decp_echantillon_analyse.json", analysis)
        files.append(str(pn.relative_to(ROOT)))

        # Stats Colmo
        tab = http_get_json("https://www.data.gouv.fr/api/1/datasets/donnees-essentielles-de-la-commande-publique-consolidees-format-tabulaire/", timeout=60)
        for r in tab.get("resources") or []:
            if (r.get("url") or "").endswith("statistiques-marches.json"):
                stats = http_get_json(r["url"], timeout=60)
                ps = write_json(day / "statistiques-marches.json", stats)
                write_json(NORM / "marches" / "decp_stats_nationales.json", {
                    "meta": {"source": "Colmo / data.gouv tabular DECP", "url": r["url"], "fetched_at": now_iso(), "fiabilite": "vérifié",
                             "note": "Somme des montants peut double-compter accords-cadres et modifications; lire la doc Colmo."},
                    "stats": stats,
                })
                files.append(str(ps.relative_to(ROOT)))
                break

        return Report("decp", True, now_iso(), since=since, files=files, records=len(marches),
                      endpoint=url, notes=f"Fichier {fname}; single-bid {analysis['single_bid_rate_pct']}%.")
    except Exception as e:
        return Report("decp", False, now_iso(), since=since, error=str(e), endpoint=DATASET)


def _analyse(marches, source_url, fname):
    proc = Counter(); single = 0; n_with = 0; sans = 0
    by_tit = defaultdict(lambda: {"n": 0, "amt": 0.0})
    furn = []
    for m in marches:
        proc[m.get("procedure") or "?"] += 1
        try:
            oi = int(m.get("offresRecues")) if m.get("offresRecues") is not None else None
        except Exception:
            oi = None
        if oi is not None:
            n_with += 1
            if oi == 1:
                single += 1
        if (m.get("procedure") or "").startswith("Marché passé sans"):
            sans += 1
        try:
            amt = float(m.get("montant") or 0)
        except Exception:
            amt = 0
        for t in m.get("titulaires") or []:
            tid = (t.get("titulaire") or {}).get("id") or "?"
            by_tit[tid]["n"] += 1
            by_tit[tid]["amt"] += amt
        obj = (m.get("objet") or "").lower(); cpv = m.get("codeCPV") or ""
        if cpv.startswith("391") or any(w in obj for w in ["chaise", "mobilier de bureau", "ameublement"]):
            furn.append(m)
    top_tit = sorted(by_tit.items(), key=lambda x: -x[1]["amt"])[:20]
    return {
        "meta": {
            "fichier": fname, "url": source_url, "fetched_at": now_iso(), "n_marches": len(marches),
            "fiabilite": "vérifié",
            "limites": "Montant = valeur marché/accord-cadre, pas prix unitaire. Échantillon mensuel.",
        },
        "procedures": [{"procedure": k, "n": v} for k, v in proc.most_common()],
        "single_bid_rate_pct": round(100 * single / max(n_with, 1), 2),
        "sans_publicite_ni_concurrence_pct": round(100 * sans / max(len(marches), 1), 2),
        "top_titulaires": [{"siret": a, "n": v["n"], "montant": round(v["amt"], 2)} for a, v in top_tit],
        "mobilier_exemples": [{
            "montant": float(m.get("montant") or 0), "cpv": m.get("codeCPV"), "procedure": m.get("procedure"),
            "offres": m.get("offresRecues"), "objet": m.get("objet"),
            "acheteur": (m.get("acheteur") or {}).get("id"),
            "titulaires": [(t.get("titulaire") or {}).get("id") for t in (m.get("titulaires") or [])],
            "formePrix": m.get("formePrix"), "date": m.get("dateNotification"),
        } for m in sorted(furn, key=lambda x: -float(x.get("montant") or 0))[:25]],
    }
