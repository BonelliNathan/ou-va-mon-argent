"""Connecteurs locaux : tirent des données publiques vers data/raw et data/ normalisées.

Usage :
  python -m connectors list
  python -m connectors <source> [--since AAAA-MM-JJ]
  python -m connectors all

Pas de service payant. Stdlib + urllib. Chaque module expose fetch(since=None) -> dict rapport.
"""
from .registry import REGISTRY, get
__all__ = ["REGISTRY", "get"]
