"""Invariants partagés des scripts data/*/build_*.py.

Un invariant est une règle qui doit toujours être vraie dans les données produites.
Chaque fonction lève InvariantViole (un SystemExit) dès qu'une règle est violée :
le script s'arrête avant d'écrire un JSON faux.

Règles couvertes :
- une clé unique pour chaque entité affichée (cles_uniques) ;
- la cohérence part = partie ÷ total sur chaque ligne (part_egale_partie_sur_total) ;
- la somme des parts égale au total (somme_egale_total) ;
- une unité de comptage explicite, « lignes » ou « entites » (unite_de_comptage).

Usage dans un script de build :
    sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1]))
    from lib import invariants
"""
from __future__ import annotations

from collections import Counter
from collections.abc import Iterable, Sequence

UNITES_DE_COMPTAGE = ("lignes", "entites")


class InvariantViole(SystemExit):
    """Arrêt du script : une règle qui doit toujours être vraie est violée."""


def _echouer(nom: str, details: Sequence[str]) -> None:
    raise InvariantViole(f"Invariant violé — {nom} :\n  " + "\n  ".join(details))


def cles_uniques(elements: Iterable[dict], cle: str, nom: str) -> None:
    """Chaque entité affichée a une clé unique (ex. « Code dépense », période)."""
    compte = Counter(e[cle] for e in elements)
    doublons = [f"{cle}={k!r} ({n} fois)" for k, n in compte.items() if n > 1]
    if doublons:
        _echouer(nom, doublons)


def part_egale_partie_sur_total(
    lignes: Iterable[dict], *, part: str, partie: str, total: str, tolerance: float, nom: str, identifiant: str
) -> None:
    """Sur chaque ligne, la part affichée vaut partie ÷ total × 100, à `tolerance` point près.

    Une ligne dont le total est absent (None) est ignorée : le total y est masqué, pas faux.
    """
    ecarts = []
    for ligne in lignes:
        if ligne.get(total) is None or ligne.get(part) is None:
            continue
        if ligne[total] == 0:
            ecarts.append(f"{ligne[identifiant]} : total nul")
            continue
        calculee = 100.0 * ligne[partie] / ligne[total]
        if abs(ligne[part] - calculee) > tolerance:
            ecarts.append(f"{ligne[identifiant]} : {part}={ligne[part]} ≠ {partie} ÷ {total} × 100 = {calculee:.2f}")
    if ecarts:
        _echouer(nom, ecarts)


def somme_egale_total(parties: Iterable[float], total: float, tolerance: float, nom: str) -> None:
    """La somme des parties (montants ou parts) égale le total, à `tolerance` près."""
    somme = sum(parties)
    if abs(somme - total) > tolerance:
        _echouer(nom, [f"somme des parties = {somme} ≠ total = {total}"])


def unite_de_comptage(unite: str | None, nom: str) -> str:
    """Exige une unité de comptage explicite : « lignes » (lignes du fichier source) ou « entites » (codes distincts)."""
    if unite not in UNITES_DE_COMPTAGE:
        _echouer(nom, [f"unité de comptage {unite!r} ; attendu l'une de {UNITES_DE_COMPTAGE}"])
    return unite


def jours_presents_au_moins_jours_votes(elus: Iterable[dict], *, nom: str, identifiant: str = "id") -> None:
    """Un élu qui a voté un jour donné était présent ce jour-là : jours présents ≥ jours où il a voté, pour chaque élu."""
    ecarts = []
    for elu in elus:
        p = elu["presence"]
        if p["presents"] < p["jours_votes"]:
            ecarts.append(f"{elu[identifiant]} : {p['presents']} jours présents < {p['jours_votes']} jours avec un vote")
    if ecarts:
        _echouer(nom, ecarts)


def toutes_vraies(conditions: Iterable[bool], nom: str, detail: object = "") -> None:
    """Chaque condition de la liste est vraie (règle propre à une source, ex. ordre croissant, fourchette crédible)."""
    if not all(conditions):
        _echouer(nom, [str(detail)])
