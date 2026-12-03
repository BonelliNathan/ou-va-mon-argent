"""TED (API v3 anonyme) : nombre d'offres reçues et motifs d'attribution directe pour les avis d'attribution français.

Champs eForms : received-submissions-type-val/-code (nombre d'offres, dont PME), procedure-type,
direct-award-justification-text-proc (motif libre d'une attribution sans mise en concurrence), buyer-name.
Périmètre : marchés au-dessus des seuils européens (≠ DECP). POST /v3/notices/search, sans clé ni compte.
--since AAAA : année de publication (défaut 2025). Débit : 1 req/s (limits.json), pages de 250 (max accepté).
"""
from __future__ import annotations
import json, urllib.request, urllib.error, time
from collections import Counter, defaultdict

from .base import Report, since_year, now_iso, write_json, NORM, ROOT, DEFAULT_UA, CTX, RAW
from . import ratelimit as rl
from .registry import register

API = "https://api.ted.europa.eu/v3/notices/search"
FIELDS = ["publication-number", "buyer-name", "received-submissions-type-val", "received-submissions-type-code",
          "procedure-type", "direct-award-justification-text-proc"]


def search(query: str, page: int = 1, limit: int = 250, retries: int = 3, token: str | None = None) -> dict:
    """Pagination par page. Le mode ITERATION (jeton) s'est révélé tronqué (jeton épuisé après 2 pages) : on découpe donc
    la période en fenêtres d'une semaine, chacune largement sous le plafond de pagination."""
    body = json.dumps({"query": query, "fields": FIELDS, "limit": limit, "page": page}).encode()
    for a in range(retries + 1):
        rl.wait(API)
        try:
            req = urllib.request.Request(API, data=body, headers={"Content-Type": "application/json", "User-Agent": DEFAULT_UA})
            with urllib.request.urlopen(req, timeout=90, context=CTX) as r:
                return json.load(r)
        except urllib.error.HTTPError as e:
            if e.code in (429, 502, 503, 504) and a < retries:
                time.sleep(rl.penalize(API, float(e.headers.get("Retry-After") or 0) or None))
                continue
            raise
    raise RuntimeError("TED : échecs répétés")


def tenders(n: dict):
    codes, vals = n.get("received-submissions-type-code") or [], n.get("received-submissions-type-val") or []
    for c, v in zip(codes, vals):
        if c == "tenders" and str(v).isdigit():
            return int(v)
    return None


def buyer(n: dict) -> str:
    b = n.get("buyer-name") or {}
    for v in b.values():
        return (v[0] if v else "") or ""
    return ""


@register("ted_offres")
def fetch(since: str | None = None, max_pages: int = 600) -> Report:
    year = since_year(since, 2025)
    from datetime import date, timedelta
    base_q = "buyer-country=FRA AND notice-type=can-standard AND publication-date>={a} AND publication-date<={b}"
    q = base_q.format(a=f"{year}0101", b=f"{year}1231") + "  (par fenêtres hebdomadaires)"
    try:
        n_all = n_known = n_one = 0
        by = defaultdict(lambda: [0, 0])
        proc = defaultdict(lambda: [0, 0])
        motifs = Counter()
        total = 0
        d0 = date(year, 1, 1)
        while d0.year == year:
            d1 = min(d0 + timedelta(days=6), date(year, 12, 31))
            wq = base_q.format(a=d0.strftime("%Y%m%d"), b=d1.strftime("%Y%m%d"))
            for page in range(1, 61):
                d = search(wq, page)
                if page == 1:
                    total += d.get("totalNoticeCount") or 0
                rows = d.get("notices") or []
                for n in rows:
                    n_all += 1
                    t = tenders(n)
                    p = n.get("procedure-type") or "NC"
                    m = n.get("direct-award-justification-text-proc")
                    if m:
                        txt = (list(m.values())[0] or [""])[0] if isinstance(m, dict) else str(m)
                        motifs[txt.strip()[:120]] += 1
                    if t is None:
                        continue
                    n_known += 1
                    one = 1 if t == 1 else 0
                    n_one += one
                    by[buyer(n)][0] += 1; by[buyer(n)][1] += one
                    proc[p][0] += 1; proc[p][1] += one
                if len(rows) < 250:
                    break
            d0 = d1 + timedelta(days=1)
        buyers = sorted([{"acheteur": k, "avis": v[0], "offre_unique": v[1], "taux_pct": round(100 * v[1] / v[0], 1)} for k, v in by.items() if v[0] >= 20],
                        key=lambda r: -r["taux_pct"])
        out = {"meta": {"source": "TED API v3 (api.ted.europa.eu)", "annee": year, "requete": q, "fetched_at": now_iso(), "fiabilite": "vérifié (avis lus via API)",
                        "perimetre": "avis d'attribution (can-standard) au-dessus des seuils UE ; nombre d'offres = BT-759 'tenders'",
                        "avis_total_annonce": total, "avis_lus": n_all, "avis_avec_nombre_offres": n_known},
               "taux_offre_unique_pct": round(100 * n_one / n_known, 1) if n_known else None,
               "par_procedure": sorted([{"procedure": k, "avis": v[0], "taux_pct": round(100 * v[1] / v[0], 1)} for k, v in proc.items()], key=lambda r: -r["avis"]),
               "acheteurs_20_avis_et_plus": buyers[:60], "motifs_attribution_directe_top": motifs.most_common(25)}
        p = write_json(NORM / "marches" / f"ted_offres_fra_{year}.json", out)
        return Report("ted_offres", n_known > 0, now_iso(), since=str(year), records=n_known, files=[str(p.relative_to(ROOT))], endpoint=API)
    except Exception as e:  # noqa: BLE001
        return Report("ted_offres", False, now_iso(), since=str(year), error=str(e), endpoint=API)
