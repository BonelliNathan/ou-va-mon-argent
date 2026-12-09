#!/usr/bin/env python3
"""API locale en lecture seule sur data/ (stdlib). http://127.0.0.1:8765/ — local uniquement, ne pas exposer.

Endpoints (JSON ; ?format=csv pour du CSV ; ?limit=&offset= pour paginer) :
  /health                         état + liste des endpoints
  /list                           fichiers sous data/
  /file/<chemin>                  fichier brut sous data/
  /communes?dep=44&q=nant&min_pop=&max_pop=&sort=-frais_personnel_eur_hab
                                  masse salariale 2024 de toutes les communes (OFGL)
  /communes/<code_insee>          une commune
  /departements?dep=23            synthèse frais de personnel par département
  /apd/pays?code=UKR&region=Maghreb&q=&annee=2024
                                  APD nette par pays (OCDE DAC2A, M USD)
  /apd/serie?code=PSE&mesure=net  série longue 2015–2024 d'un receveur (pays, agrégat ou organisation)
  /apd/multilaterales             contributions de la France aux organisations (CE, FED, UNRWA…)
  /decp/acheteurs?q=marseille&min_taux=50&min_n=200&annee=2025
                                  taux d'offre unique par acheteur
  /decp/titulaires?q=sfr&siret=&annee=2025
                                  titulaires récurrents
  /ugap/annees                    marchés passés par l'UGAP (DECP)
  /recap                          ticket de la France (recettes, dépenses, déficit, dette Eurostat, aide, marchés)
  /dette                          dette de Maastricht des administrations publiques (Eurostat, depuis recap.json)
  /dette/detenteurs               détenteurs de la dette négociable de l'État (Banque de France, Webstat DET2)
  /dette/interets                 intérêts versés chaque année par toutes les administrations publiques (Eurostat D.41) + budget de l'État
  /niches?sort=-m2026&q=recherche  dépenses fiscales 2026 (Budget vert PLF 2026) : total et plus grosses niches
  /deputes?groupe=RN&q=martin&situation=incompatibilite
                                  députés en exercice (lignes HATVP par année dans `ht`, sièges vacants dans `vacants`). situation = incompatibilite | fonction | deport | mission | mandat
  /deputes/<id>                   un député (ex. /deputes/PA793214), plus le barème de rémunération
  /eurodeputes?groupe=PPE&q=keller
                                  eurodéputés élus en France (en fonction et mandats clos de la législature)
  /eurodeputes/<id>               un eurodéputé (identifiant MEP), plus le barème
Paramètre `sort` : nom de colonne, préfixe '-' pour décroissant.
Les JSON du site (recap, niches, députés, dette) sont lus dans app/src/data/ s'ils n'existent pas sous data/.
"""
from __future__ import annotations
import csv
import io
import json
from functools import lru_cache
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, unquote, urlparse

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "data"
# JSON du site (ticket, niches, députés) sont générés dans app/src/data/ (copie éventuelle dans app/public/).
CHERCHE = (DATA, ROOT / "app" / "src" / "data", ROOT / "app" / "public")


@lru_cache(maxsize=32)
def _load(rel: str):
    for base in CHERCHE:
        p = (base / rel).resolve()
        if p.is_file() and any(str(p).startswith(str(b.resolve())) for b in CHERCHE):
            return json.loads(p.read_text(encoding="utf-8"))
    return None


def _deputes() -> dict:
    """deputes.json (données légères) avec, pour chaque député, ses lignes HATVP (`ht`, lues dans deputes-declarations.json)."""
    donnees = _load("deputes.json") or {}
    declarations = _load("deputes-declarations.json") or {}
    deputes = [{**d, "ht": declarations.get(d.get("id"), [])} for d in donnees.get("deputes") or []]
    return {**donnees, "deputes": deputes}


def _rows(rel: str) -> list[dict]:
    d = _load(rel)
    if d is None:
        return []
    return d.get("rows", d) if isinstance(d, dict) else d


def _meta(rel: str) -> dict:
    d = _load(rel)
    return (d or {}).get("meta", {}) if isinstance(d, dict) else {}


def _num(v):
    try:
        return float(v)
    except (TypeError, ValueError):
        return None


def _filter(rows, q: dict, text_fields=(), eq=(), ranges=()):
    out = rows
    if q.get("q") and text_fields:
        s = q["q"].lower()
        out = [r for r in out if any(s in str(r.get(f) or "").lower() for f in text_fields)]
    for param, field in eq:
        if q.get(param):
            vals = {v.strip().lower() for v in q[param].split(",")}
            out = [r for r in out if str(r.get(field) or "").lower() in vals]
    for param, field, op in ranges:
        if q.get(param) is not None:
            lim = _num(q[param])
            if lim is not None:
                out = [r for r in out if _num(r.get(field)) is not None and (_num(r[field]) >= lim if op == ">=" else _num(r[field]) <= lim)]
    if q.get("sort"):
        k = q["sort"].lstrip("-")
        rev = q["sort"].startswith("-")
        out = sorted(out, key=lambda r: (_num(r.get(k)) is None, _num(r.get(k)) if _num(r.get(k)) is not None else str(r.get(k) or "")), reverse=rev)
    return out


def _page(rows, q):
    limit = int(q.get("limit") or 100)
    offset = int(q.get("offset") or 0)
    return rows[offset: offset + min(limit, 5000)], len(rows), limit, offset


def _year(q, default):
    return q.get("annee") or default


def route(path: str, q: dict):
    """Retourne (status, payload_dict|None, rows|None, meta)."""
    if path in ("/", "/health"):
        doc = (__doc__ or "").split("Endpoints")[1]
        return 200, {"ok": True, "doc": "Endpoints" + doc, "note": "Local only. Ne pas exposer."}, None, {}
    if path == "/list":
        return 200, {"files": sorted(str(p.relative_to(DATA)) for p in DATA.rglob("*") if p.is_file() and p.suffix in {".json", ".csv"} and "_http_cache" not in p.parts)}, None, {}

    if path == "/communes":
        rel = f"communes/frais_personnel_communes_{_year(q, '2024')}.json"
        rows = _filter(_rows(rel), q, text_fields=("commune", "com_code"), eq=(("dep", "dep"),),
                       ranges=(("min_pop", "population", ">="), ("max_pop", "population", "<="),
                               ("min_eur_hab", "frais_personnel_eur_hab", ">="), ("max_eur_hab", "frais_personnel_eur_hab", "<=")))
        return 200, None, rows, _meta(rel)
    if path.startswith("/communes/"):
        code = path.split("/")[2]
        rel = f"communes/frais_personnel_communes_{_year(q, '2024')}.json"
        hit = [r for r in _rows(rel) if r.get("com_code") == code]
        return (200, {"meta": _meta(rel), "commune": hit[0]}, None, {}) if hit else (404, {"error": "commune inconnue"}, None, {})
    if path == "/departements":
        rel = f"communes/frais_personnel_departements_{_year(q, '2024')}.json"
        return 200, None, _filter(_rows(rel), q, eq=(("dep", "dep"),)), _meta(rel)

    if path == "/apd/pays":
        app = _load("aide-app.json") or {}
        rows = [{k: v for k, v in p.items() if not isinstance(v, dict)} for p in app.get("pays", [])]
        annee = q.get("annee")
        if annee and annee != "2024":
            serie = {(r["receveur_code"]): r["valeur_musd"] for r in _rows("international/apd_receveurs_2015_2024.json")
                     if r["mesure"] == "net" and str(r["annee"]) == annee and r["type"] == "pays"}
            for r in rows:
                r[f"net_{annee}"] = serie.get(r["code"])
        rows = _filter(rows, q, text_fields=("nom", "code"), eq=(("code", "code"), ("region", "region")),
                       ranges=(("min", "net_2024", ">="),))
        return 200, None, rows, {**(app.get("meta") or {}), "unite": "M USD courants"}
    if path == "/apd/serie":
        rel = "international/apd_receveurs_2015_2024.json"
        if not q.get("code"):
            return 400, {"error": "paramètre code requis (ex. UKR, PSE, 4EU002, F)"}, None, {}
        rows = _filter(_rows(rel), q, eq=(("code", "receveur_code"), ("mesure", "mesure"), ("type", "type")))
        return 200, None, rows, _meta(rel)
    if path == "/apd/multilaterales":
        rel = "international/apd_multilaterales.json"
        return 200, None, _filter(_rows(rel), q, text_fields=("receveur", "receveur_code"), eq=(("annee", "annee"), ("code", "receveur_code"))), _meta(rel)

    if path == "/decp/acheteurs":
        rel = f"marches/decp_acheteurs_offre_unique_{_year(q, '2025')}.json"
        q.setdefault("sort", "-n_offres_connues")
        rows = _filter(_rows(rel), q, text_fields=("nom", "acheteur_id"), eq=(("siret", "acheteur_id"),),
                       ranges=(("min_taux", "taux_offre_unique_pct", ">="), ("max_taux", "taux_offre_unique_pct", "<="),
                               ("min_n", "n_offres_connues", ">=")))
        return 200, None, rows, _meta(rel)
    if path == "/decp/titulaires":
        rel = f"marches/decp_titulaires_recurrents_{_year(q, '2025')}.json"
        rows = _filter(_rows(rel), q, text_fields=("nom", "titulaire_siret"), eq=(("siret", "titulaire_siret"),),
                       ranges=(("min_n", "n_marches", ">="),))
        return 200, None, rows, _meta(rel)
    if path == "/ugap/annees":
        rel = "marches/ugap_marches_par_annee.json"
        return 200, None, _rows(rel), _meta(rel)

    if path == "/recap":
        d = _load("recap.json")
        return (200, d, None, {}) if d else (404, {"error": "recap.json introuvable"}, None, {})
    if path == "/dette/detenteurs":
        d = _load("dette.json")
        if not d:
            return 404, {"error": "dette.json introuvable"}, None, {}
        return 200, d, None, {}
    if path == "/dette/interets":
        d = _load("dette-interets.json")
        if not d:
            return 404, {"error": "dette-interets.json introuvable"}, None, {}
        return 200, d, None, {}
    if path == "/dette":
        d = _load("recap.json") or {}
        dette = d.get("dette") if isinstance(d, dict) else None
        if not dette:
            return 404, {"error": "dette absente de recap.json"}, None, {}
        return 200, {"meta": {"source": dette.get("source"), "source_url": dette.get("source_url"), "perimetre": "administrations publiques (APU), dette de Maastricht"}, "dette": dette}, None, {}
    if path == "/niches":
        d = _load("niches.json") or {}
        rows = list(d.get("top") or [])
        q.setdefault("sort", "-m2026")
        rows = _filter(rows, q, text_fields=("libelle", "code", "impot", "mission"))
        meta = {k: v for k, v in d.items() if k != "top"}
        return 200, None, rows, meta
    if path == "/deputes":
        d = _deputes()
        rows = list(d.get("deputes") or [])
        if q.get("groupe") and "g" not in q:
            q = {**q, "g": q["groupe"]}
        rows = _filter(rows, q, text_fields=("nom", "prenom", "id", "d"), eq=(("g", "g"),))
        situation = (q.get("situation") or "").lower()
        if situation == "incompatibilite":
            rows = [r for r in rows if r.get("inc")]
        elif situation == "fonction":
            rows = [r for r in rows if r.get("roles")]
        elif situation == "deport":
            rows = [r for r in rows if r.get("dx")]
        elif situation == "mission":
            rows = [r for r in rows if r.get("ms")]
        elif situation == "mandat":
            rows = [r for r in rows if r.get("lo")]
        meta = {k: v for k, v in d.items() if k not in ("deputes",)}
        return 200, None, rows, meta
    if path.startswith("/deputes/"):
        ident = path.split("/")[2]
        d = _deputes()
        hit = next((r for r in d.get("deputes") or [] if str(r.get("id") or "").lower() == ident.lower()), None)
        if not hit:
            return 404, {"error": "député inconnu", "id": ident}, None, {}
        return 200, {"meta": d.get("meta") or {}, "remuneration": d.get("remuneration"), "depute": hit}, None, {}
    if path == "/eurodeputes":
        d = _load("eurodeputes.json") or {}
        rows = list(d.get("elus") or [])
        if q.get("groupe") and "groupe" not in q:
            q = {**q, "groupe": q["groupe"]}
        rows = _filter(rows, q, text_fields=("nom", "prenom", "id", "parti"), eq=(("groupe", "groupe"),))
        meta = {k: v for k, v in d.items() if k != "elus"}
        return 200, None, rows, meta
    if path.startswith("/eurodeputes/"):
        ident = path.split("/")[2]
        d = _load("eurodeputes.json") or {}
        hit = next((r for r in d.get("elus") or [] if str(r.get("id") or "") == ident), None)
        if not hit:
            return 404, {"error": "eurodéputé inconnu", "id": ident}, None, {}
        return 200, {"meta": d.get("meta") or {}, "remuneration": d.get("remuneration"), "elu": hit}, None, {}

    return 404, {"error": "endpoint inconnu", "voir": "/health"}, None, {}


class Handler(BaseHTTPRequestHandler):
    def _send(self, status: int, body: bytes, ctype: str):
        self.send_response(status)
        self.send_header("Content-Type", ctype + "; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Access-Control-Allow-Origin", "http://localhost:5173")
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        u = urlparse(self.path)
        path = unquote(u.path).rstrip("/") or "/"
        q = {k: v[-1] for k, v in parse_qs(u.query).items()}
        if path.startswith("/file/"):
            target = (DATA / path[len("/file/"):]).resolve()
            if not str(target).startswith(str(DATA.resolve())) or not target.is_file():
                return self._send(404, b'{"error":"introuvable"}', "application/json")
            return self._send(200, target.read_bytes(), "application/json" if target.suffix == ".json" else "text/csv")
        try:
            status, payload, rows, meta = route(path, q)
        except Exception as e:  # noqa: BLE001
            return self._send(500, json.dumps({"error": str(e)}).encode(), "application/json")
        if rows is not None:
            page, total, limit, offset = _page(rows, q)
            if q.get("format") == "csv":
                buf = io.StringIO()
                cols = list(dict.fromkeys(k for r in page for k in r if not isinstance(r[k], (dict, list))))
                w = csv.DictWriter(buf, fieldnames=cols, extrasaction="ignore")
                w.writeheader()
                w.writerows(page)
                return self._send(status, buf.getvalue().encode(), "text/csv")
            payload = {"meta": meta, "total": total, "limit": limit, "offset": offset, "rows": page}
        self._send(status, json.dumps(payload, ensure_ascii=False).encode(), "application/json")

    def log_message(self, fmt, *args):
        print("[api]", fmt % args)


if __name__ == "__main__":
    host, port = "127.0.0.1", 8765
    print(f"API locale sur http://{host}:{port}/ (données : {DATA})")
    ThreadingHTTPServer((host, port), Handler).serve_forever()
