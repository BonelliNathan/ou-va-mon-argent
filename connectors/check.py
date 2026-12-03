"""Tests de fumée EN DIRECT : une requête légère par source, avec validation du contenu.

Usage : python3 -m connectors check [source ...]
Sortie : tableau OK/KO + data/raw/connectors_check.json. Code retour 1 si une source attendue OK échoue.
Aucun contournement : TLS vérifié, pas de cookies, pas de proxy.
"""
from __future__ import annotations
import json
import time
from typing import Callable

from .base import http_get, now_iso, write_json, ROOT

ODS_DEC = "https://data.economie.gouv.fr/api/explore/v2.1/catalog/datasets"


def _json_has(*keys: str) -> Callable[[bytes], str | None]:
    def v(b: bytes):
        d = json.loads(b)
        for k in keys:
            if k not in d:
                return f"clé absente: {k}"
            d2 = d[k]
            if isinstance(d2, list) and not d2:
                return f"liste vide: {k}"
        return None
    return v


def _min_bytes(n: int, startswith: bytes | None = None):
    def v(b: bytes):
        if len(b) < n:
            return f"réponse trop courte ({len(b)} o)"
        if startswith and not b.lstrip().startswith(startswith):
            return "format inattendu"
        return None
    return v


def _zip(b: bytes):
    return None if b[:2] == b"PK" else "pas un ZIP"


# source -> (url, validateur, attendu_ok)
CHECKS: dict[str, tuple[str, Callable[[bytes], str | None], bool]] = {
    "ofgl": ("https://data.ofgl.fr/api/explore/v2.1/catalog/datasets/ofgl-base-communes-consolidee/records?limit=1", _json_has("results"), True),
    "cic": (f"{ODS_DEC}/comptes-individuels-des-communes-fichier-global-2025/records?limit=1", _json_has("results"), True),
    "decp": ("https://www.data.gouv.fr/api/1/datasets/donnees-essentielles-de-la-commande-publique-fichiers-consolides/", _json_has("resources"), True),
    "decp_tabular": ("https://www.data.gouv.fr/api/1/datasets/donnees-essentielles-de-la-commande-publique-consolidees-format-tabulaire/", _json_has("resources"), True),
    "hatvp": ("https://www.hatvp.fr/livraison/opendata/liste.csv", _min_bytes(10_000), True),
    "sirene": ("https://recherche-entreprises.api.gouv.fr/search?q=ugap&per_page=1", _json_has("results"), True),
    "point_indice": ("https://www.data.gouv.fr/api/1/datasets/valeur-du-point-dindice-majore-de-la-fonction-publique/", _json_has("resources"), True),
    "paris_subventions": ("https://opendata.paris.fr/api/explore/v2.1/catalog/datasets/subventions-associations-votees-/records?limit=1", _json_has("results"), True),
    "ccomptes": ("https://www.data.gouv.fr/api/1/organizations/cour-des-comptes/datasets/?page_size=1", _json_has("data"), True),
    "loire_atlantique": ("https://data.ofgl.fr/api/explore/v2.1/catalog/datasets/ofgl-base-communes-consolidee/records?limit=1&refine=dep_code:44", _json_has("results"), True),
    "nantes_marches": ("https://data.nantesmetropole.fr/api/explore/v2.1/catalog/datasets/244400404_marches-publics-conclus-2025-nantes/records?limit=1", _json_has("results"), True),
    "megalis": ("https://www.data.gouv.fr/api/1/datasets/donnees-essentielles-du-profil-acheteur-megalis-bretagne-schema-arretes-2022/", _json_has("resources"), True),
    "protection_sociale": ("https://data.drees.solidarites-sante.gouv.fr/api/explore/v2.1/catalog/datasets/305_les-comptes-de-la-protection-sociale/records?limit=1", _json_has("results"), True),
    "depenses_fiscales": (f"{ODS_DEC}/plf-2026-budget-vert/records?limit=1", _json_has("results"), True),
    "operateurs": (f"{ODS_DEC}/plf-2027-pap-operateurs-subventions-lfi-n-1-et-plf-n/records?limit=1", _json_has("results"), True),
    "ameli": ("https://www.data.gouv.fr/api/1/datasets/open-damir-base-complete-sur-les-depenses-dassurance-maladie-interregimes/", _json_has("resources"), True),
    "ghs": ("https://www.atih.sante.fr/sites/default/files/content/documents/2026%20-%20ghs_web_20260101.zip", _zip, True),
    "oecd_dac2a": ("https://sdmx.oecd.org/public/rest/data/OECD.DCD.FSD,DSD_DAC2@DF_DAC2A,1.7/FRA.UKR.206.USD.V?startPeriod=2024&endPeriod=2024&format=csvfilewithlabels", _min_bytes(200, b"STRUCTURE"), True),
    # Replis open data de ugap / oecp (attendus OK)
    "ugap_repli_decp": (f"{ODS_DEC}/decp-2022-marches-valides/records?limit=1&where=startswith(acheteur_id,%22776056467%22)", _json_has("results"), True),
    "oecp_repli_place": (f"{ODS_DEC}/marches-publics-conclus-recenses-sur-la-plateforme-des-achats-de-letat-/records?limit=1", _json_has("results"), True),
    "ofgl_communes": ("https://data.ofgl.fr/api/explore/v2.1/catalog/datasets/ofgl-base-communes-consolidee/records?limit=1&where=agregat%3D%27Frais%20de%20personnel%27", _json_has("results"), True),
    "medicaments_prix": ("https://base-donnees-publique.medicaments.gouv.fr/download/file/CIS_CIP_bdpm.txt", _min_bytes(1_000_000), True),
    "decp_ods": (f"{ODS_DEC}/decp-2022-marches-valides/records?limit=1", _json_has("results"), True),
    "decp_pourquoi_unique": (f"{ODS_DEC}/decp-2022-marches-valides/records?limit=1&where=offresrecues%3D%271%27", _json_has("results"), True),
    "sirene_bulk": ("https://www.data.gouv.fr/api/1/datasets/base-sirene-des-entreprises-et-de-leurs-etablissements-siren-siret/", _json_has("resources"), True),
    "decp_offre_unique_robuste": (f"{ODS_DEC}/decp-2022-marches-valides/records?limit=1&select=acheteur_id,offresrecues,montant,procedure,objet&where=offresrecues%3D%271%27", _json_has("results"), True),
    "boamp_offres": ("https://boamp-datadila.opendatasoft.com/api/explore/v2.1/catalog/datasets/boamp/records?limit=1&select=idweb,famille&where=famille%3D%27MAPA%27", _json_has("results"), True),
    "bpu_pilote": ("https://www.velizy-villacoublay.fr/robots.txt", _min_bytes(20), True),
    "ted_offres": ("POST:https://api.ted.europa.eu/v3/notices/search", _json_has("notices", "totalNoticeCount"), True),
    # Sources historiquement KO : vérifiées pour mémoire, n'échouent pas le check global.
    "ugap": ("https://www.ugap.fr/", _min_bytes(1000), False),
    "oecp": ("https://www.economie.gouv.fr/daj/observatoire-economique-commande-publique", _min_bytes(1000), False),
}


def run(names: list[str] | None = None) -> int:
    names = names or sorted(CHECKS)
    out = []
    bad_expected = 0
    for n in names:
        if n not in CHECKS:
            print(f"{n:20} ??  pas de test défini")
            continue
        url, val, expected = CHECKS[n]
        t0 = time.time()
        try:
            if url.startswith("POST:"):  # TED : API de recherche en POST anonyme (une seule notice demandée)
                from . import ted_offres
                body = json.dumps(ted_offres.search("buyer-country=FRA AND notice-type=can-standard AND publication-date>=20250106 AND publication-date<=20250110", limit=1, retries=1)).encode()
            else:
                body = http_get(url, timeout=45, retries=1)
            err = val(body)
        except Exception as e:  # noqa: BLE001
            err = f"{type(e).__name__}: {str(e)[:120]}"
            body = b""
        ms = int((time.time() - t0) * 1000)
        ok = err is None
        if expected and not ok:
            bad_expected += 1
        tag = "OK" if ok else ("KO" if expected else "KO (connu)")
        print(f"{n:20} {tag:11} {ms:6d} ms  {err or str(len(body)) + ' o'}")
        out.append({"source": n, "ok": ok, "attendu_ok": expected, "ms": ms, "erreur": err, "url": url})
    write_json(ROOT / "data" / "raw" / "connectors_check.json", {"checked_at": now_iso(), "results": out})
    print(f"\n{sum(r['ok'] for r in out)}/{len(out)} OK — échecs inattendus : {bad_expected}")
    return 1 if bad_expected else 0
