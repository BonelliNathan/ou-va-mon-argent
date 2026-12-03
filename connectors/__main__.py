"""CLI: python -m connectors <source>|list|all [--since YYYY-MM-DD|YYYY]"""
from __future__ import annotations
import argparse, json, sys

# Import side-effects: register connectors
from . import ofgl, decp, hatvp, sirene, point_indice, paris_subventions, ccomptes, ugap, oecp, cic, loire_atlantique, nantes_marches, megalis, protection_sociale, depenses_fiscales, operateurs, ameli, ghs  # noqa: F401
from .registry import REGISTRY
from .base import write_json, ROOT


def main(argv=None):
    p = argparse.ArgumentParser(prog="python -m connectors", description="Connecteurs open data → data/raw + data/")
    p.add_argument("source", help="nom du connecteur, 'list' ou 'all'")
    p.add_argument("--since", default=None, help="AAAA ou AAAA-MM-JJ selon le connecteur")
    args = p.parse_args(argv)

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
        rep = REGISTRY[name](since=args.since)
        reports.append(rep.to_dict())
        status = "OK" if rep.ok else "KO"
        print(f"  {status} records={rep.records} error={rep.error or ''} notes={rep.notes}", flush=True)

    out = ROOT / "data" / "raw" / "connectors_last_run.json"
    write_json(out, {"reports": reports})
    print(f"Rapport: {out}")
    return 0 if all(r["ok"] for r in reports) else 1


if __name__ == "__main__":
    raise SystemExit(main())
