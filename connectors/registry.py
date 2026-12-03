from __future__ import annotations
from typing import Callable, Dict

# Populated by importing modules
REGISTRY: Dict[str, Callable] = {}

def register(name: str):
    def deco(fn):
        REGISTRY[name] = fn
        fn.source_name = name
        return fn
    return deco

def get(name: str):
    if name not in REGISTRY:
        raise KeyError(f"Source inconnue: {name}. Connues: {sorted(REGISTRY)}")
    return REGISTRY[name]
