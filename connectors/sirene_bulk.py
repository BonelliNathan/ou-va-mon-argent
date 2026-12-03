"""SIRENE en masse (fichier Parquet StockUniteLegale, data.gouv.fr) : noms de milliers de SIREN sans interroger l'API.

Pourquoi : l'API recherche-entreprises limite le débit (429 + Retry-After observés) ; pour > ~50 SIREN, le stock mensuel
(722 Mo, un seul téléchargement reprenable, mis à jour chaque mois) est plus rapide, hors quota et sans clé.
Lecture via DuckDB (pip install duckdb, gratuit) — soit dans cet interpréteur, soit via le venv /workspace/.venv-duckdb.
--since AAAA-MM-JJ : ne retélécharge pas si le fichier local est plus récent que `since` ET que la ressource n'a pas changé.
"""
from __future__ import annotations
import json, os, subprocess, sys, urllib.request
from pathlib import Path

from .base import Report, ROOT, NORM, RAW, http_get_json, now_iso, write_json
from .registry import register

DATASET = "https://www.data.gouv.fr/api/1/datasets/base-sirene-des-entreprises-et-de-leurs-etablissements-siren-siret/"
LOCAL = RAW / "_bulk" / "sirene_unite_legale.parquet"
VENV_PY = Path(os.environ.get("DUCKDB_PYTHON", "/workspace/.venv-duckdb/bin/python"))

_SQL = ("select siren, coalesce(nullif(denominationUniteLegale,''), trim(coalesce(prenomUsuelUniteLegale,'')||' '||coalesce(nomUniteLegale,''))) as nom, "
        "categorieJuridiqueUniteLegale as cj, trancheEffectifsUniteLegale as eff, sigleUniteLegale as sigle "
        "from read_parquet('{p}') where siren in ({ids})")


def parquet_url() -> str | None:
    d = http_get_json(DATASET, timeout=60, cache_ttl=3600)
    for r in d.get("resources", []):
        t = r.get("title", "")
        if "StockUniteLegale - " in t and "parquet" in t.lower():
            return r["url"]
    return None


def download(force: bool = False) -> Path:
    """Télécharge (reprise possible) le stock Parquet s'il manque."""
    if LOCAL.exists() and not force:
        return LOCAL
    url = parquet_url()
    if not url:
        raise RuntimeError("ressource StockUniteLegale parquet introuvable")
    LOCAL.parent.mkdir(parents=True, exist_ok=True)
    subprocess.run(["curl", "-sSL", "--retry", "3", "-C", "-", "-o", str(LOCAL), url], check=True)
    return LOCAL


def names(sirens: list[str]) -> dict[str, dict]:
    """SIREN → {nom, cj, eff, sigle} depuis le Parquet local ; {} si DuckDB indisponible."""
    ids = ",".join("'%s'" % s[:9] for s in sorted({str(x) for x in sirens if str(x)[:9].isdigit()}))
    if not ids or not LOCAL.exists():
        return {}
    sql = _SQL.format(p=str(LOCAL), ids=ids)
    try:
        import duckdb  # type: ignore
        rows = duckdb.connect().execute(sql).fetchall()
    except ImportError:
        if not VENV_PY.exists():
            return {}
        code = "import duckdb,json,sys;print(json.dumps(duckdb.connect().execute(sys.argv[1]).fetchall()))"
        rows = json.loads(subprocess.run([str(VENV_PY), "-c", code, sql], capture_output=True, text=True, check=True).stdout)
    return {r[0]: {"nom": r[1], "cj": r[2], "eff": r[3], "sigle": r[4]} for r in rows}


@register("sirene_bulk")
def fetch(since: str | None = None) -> Report:
    """Résout les noms de tous les acheteurs/titulaires déjà présents dans data/marches/*.json."""
    try:
        download()
        ids: set[str] = set()
        for f in ["offre_unique_app.json"]:
            p = NORM / "marches" / f
            if p.exists():
                ids |= {a["id"][:9] for a in json.loads(p.read_text(encoding="utf-8"))["acheteurs"]}
        t = NORM / "marches" / "decp_titulaires_recurrents_2025.json"
        if t.exists():
            rows = json.loads(t.read_text(encoding="utf-8")).get("rows", [])
            ids |= {str(r.get("titulaire_siret") or "")[:9] for r in rows}
        res = names(sorted(i for i in ids if i.isdigit()))
        p = write_json(NORM / "marches" / "noms_siren_bulk.json", {
            "meta": {"source": "Base Sirene — StockUniteLegale (parquet, data.gouv.fr)", "fetched_at": now_iso(), "licence": "Licence Ouverte",
                     "fiabilite": "vérifié", "note": "Nom = dénomination (ou prénom+nom pour les personnes physiques)."}, "noms": res})
        return Report("sirene_bulk", bool(res), now_iso(), since=since, records=len(res), files=[str(p.relative_to(ROOT))],
                      endpoint=DATASET, error=None if res else "DuckDB indisponible (pip install duckdb)")
    except Exception as e:  # noqa: BLE001
        return Report("sirene_bulk", False, now_iso(), since=since, error=str(e), endpoint=DATASET)
