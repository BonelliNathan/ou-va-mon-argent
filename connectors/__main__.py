"""CLI: python -m connectors <source>|list|all|check [--since YYYY-MM-DD|YYYY|auto]"""
from __future__ import annotations
import argparse, json, sys

# Import side-effects: register connectors
from . import ofgl, decp, hatvp, sirene, point_indice, paris_subventions, ccomptes, ugap, oecp, cic, loire_atlantique, nantes_marches, megalis, protection_sociale, depenses_fiscales, operateurs, ameli, ghs, decp_ods, ofgl_communes, oecd_apd, medicaments_prix, decp_pourquoi_unique, sirene_bulk, ted_offres, decp_offre_unique_robuste, boamp_offres, bpu_pilote  # noqa: F401
from .registry import REGISTRY
from .base import write_json, ROOT, last_run, mark_run


def main(argv=None):
    p = argparse.ArgumentParser(prog="python -m connectors", description="Connecteurs open data → data/raw + data/")
    p.add_argument("source", help="nom du connecteur, 'list', 'all' ou 'check'")
    p.add_argument("extra", nargs="*", help="pour check : sources à tester")
    p.add_argument("--since", default=None, help="AAAA, AAAA-MM-JJ, ou 'auto' (= date du dernier run OK)")
    args = p.parse_args(argv)

    if args.source == "check":
        from .check import run
        return run(args.extra or None)

    if args.source == "list":
        for name in sorted(REGISTRY):
            doc = (REGISTRY[name].__doc__ or "").strip().splitlines()[0] if REGISTRY[name].__doc__ else ""
            print(f"{name:20} {doc}")
        return 0

    names = sorted(REGISTRY) if args.source == "all" else [args.source]
    reports = []
    for name in names:
        if name not in REGISTRY:
            print(f"ERREUR: source inconnue: {name}", file=sys.stderr)
            return 2
        print(f"→ {name} ...", flush=True)
        since = last_run(name) if args.since == "auto" else args.since
        rep = REGISTRY[name](since=since)
        mark_run(name, rep.ok)
        reports.append(rep.to_dict())
        status = "OK" if rep.ok else "KO"
        print(f"  {status} records={rep.records} error={rep.error or ''} notes={rep.notes}", flush=True)

    out = ROOT / "data" / "raw" / "connectors_last_run.json"
    write_json(out, {"reports": reports})
    print(f"Rapport: {out}")
    return 0 if all(r["ok"] for r in reports) else 1


if __name__ == "__main__":
    raise SystemExit(main())
