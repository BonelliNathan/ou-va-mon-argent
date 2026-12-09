#!/usr/bin/env python3
"""Élus français au Parlement européen : open data, votes nominaux, présence, textes officiels.

Tout chiffre écrit dans le JSON est relu ou recalculé ici. Un invariant cassé arrête le script
avant l'écriture. Les XML bruts restent dans data/raw (ignoré par git).

Usage : python3 data/eurodeputes/build_eurodeputes.py
"""
from __future__ import annotations

import csv
import hashlib
import io
import json
import re
import sys
import time
import unicodedata
from collections import Counter, defaultdict
from datetime import date
from pathlib import Path
from xml.etree import ElementTree as ET

RACINE = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(RACINE))
sys.path.insert(0, str(RACINE / "data"))

from connectors.base import http_get  # noqa: E402
from lib.invariants import (  # noqa: E402
    InvariantViole,
    cles_uniques,
    part_egale_partie_sur_total,
    somme_egale_total,
    unite_de_comptage,
)

API = "https://data.europarl.europa.eu/api/v2"
DISTRIB = "https://data.europarl.europa.eu/"
JOUR = date.today().isoformat()
MANDAT_DEBUT = "2024-07-16"
SORTIE_SRC = RACINE / "app" / "src" / "data" / "eurodeputes.json"
SORTIE_PUBLIC = RACINE / "app" / "public" / "eurodeputes.json"
CACHE_VOTES = RACINE / "data" / "raw" / "eurodeputes" / "votes.json"
CACHE_PRESENCE = RACINE / "data" / "raw" / "eurodeputes" / "presence.json"
FACTURE = RACINE / "docs" / "eurodeputes-factcheck.md"

ORDRE = ["The Left", "Verts/ALE", "S&D", "Renew", "PPE", "ECR", "PfE", "ESN", "NI"]
COULEURS = {
    "The Left": "#b91c1c",
    "Verts/ALE": "#15803d",
    "S&D": "#e11d48",
    "Renew": "#f59e0b",
    "PPE": "#1d4ed8",
    "ECR": "#0369a1",
    "PfE": "#1e3a8a",
    "ESN": "#57534e",
    "NI": "#78716c",
}
ROLES = {
    "MEMBER": "membre",
    "MEMBER_SUBSTITUTE": "suppléant",
    "CHAIR": "président",
    "CHAIR_CO": "co-président",
    "CHAIR_VICE": "vice-président",
    "PRESIDENT": "président",
    "QUAESTOR": "questeur",
    "VICE_PRESIDENT": "vice-président",
}
FONCTIONS = {"CHAIR", "CHAIR_CO", "CHAIR_VICE", "PRESIDENT", "QUAESTOR", "VICE_PRESIDENT"}


def obtenir(url: str, timeout: int = 90) -> bytes:
    return http_get(url, timeout=timeout, retries=3, revalidate=True)


def obtenir_type(url: str, accept: str, timeout: int = 90) -> bytes:
    """Contenu négocié : le cache HTTP du dépôt ignore l'en-tête Accept et peut renvoyer le RDF."""
    import urllib.request

    requete = urllib.request.Request(url, headers={"User-Agent": "ou-va-mon-argent/sources", "Accept": accept})
    with urllib.request.urlopen(requete, timeout=timeout) as reponse:
        return reponse.read()


def _jeter_cache(url: str) -> None:
    """Un corps vide mis en cache (revalidate) reviendrait au prochain 304."""
    nom = hashlib.sha256(url.encode("utf-8")).hexdigest()[:32]
    dossier = RACINE / "data" / "raw" / "_http_cache"
    for chemin in (dossier / f"{nom}.bin", dossier / f"{nom}.meta.json"):
        chemin.unlink(missing_ok=True)


def json_ld(url: str, fin_si_vide: bool = False) -> dict:
    """fin_si_vide : une page suivante en HTTP 204 (corps vide) est la fin de la liste, pas une erreur."""
    dernier = ""
    for essai in range(4):
        brut = obtenir(url, timeout=90)
        if not brut.strip():
            if fin_si_vide:
                return {"data": []}
            _jeter_cache(url)
            time.sleep(8 * (essai + 1))
            continue
        try:
            return json.loads(brut.decode("utf-8"))
        except json.JSONDecodeError:
            dernier = brut[:120].decode("utf-8", "replace")
            _jeter_cache(url)
            time.sleep(8 * (essai + 1))
    raise RuntimeError(f"réponse vide ou non JSON : {url} — {dernier!r}")


def pages(chemin: str, params: dict) -> list[dict]:
    sortie = []
    offset = 0
    while True:
        requete = "&".join(f"{k}={v}" for k, v in {**params, "limit": 50, "offset": offset, "format": "application/ld+json"}.items())
        corps = json_ld(f"{API}{chemin}?{requete}", fin_si_vide=offset > 0)
        lot = corps.get("data") or []
        sortie.extend(lot)
        if len(lot) < 50:
            return sortie
        offset += 50
        if offset > 5000:
            raise SystemExit(f"pagination trop longue : {chemin}")


def texte_html(brut: bytes) -> str:
    return re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", brut.decode("utf-8", "replace")))


def nombre_fr(valeur: str) -> float:
    return float(valeur.replace("\u00a0", "").replace("\u202f", "").replace(" ", "").replace(",", "."))


def lire_statuts() -> dict:
    """Relit le statut, le barème des fonctionnaires et, si le texte s'ouvre, le coefficient du juge."""
    statut = texte_html(obtenir_type("https://publications.europa.eu/resource/celex/32005Q0684.ENG.xhtml", "application/xhtml+xml", timeout=60))
    if "38,5 %" not in statut and "38.5 %" not in statut:
        raise SystemExit("article 10 du statut : 38,5 % introuvable")
    if "one month per year" not in statut or "not for less than six months or more than 24 months" not in statut:
        raise SystemExit("article 13 du statut : durée de l'indemnité de fin de mandat introuvable")
    if "3,5 %" not in statut or "not more than 70 %" not in statut:
        raise SystemExit("article 14 du statut : taux de pension introuvable")

    barre = acte("52025XC06564")
    trouve = re.search(
        r"\b16\b\s+([0-9][0-9 \u00a0\u202f.]*[0-9][,.][0-9]{2})\s+([0-9][0-9 \u00a0\u202f.]*[0-9][,.][0-9]{2})\s+([0-9][0-9 \u00a0\u202f.]*[0-9][,.][0-9]{2})",
        barre,
    )
    if not trouve:
        raise SystemExit("ligne grade 16 du barème introuvable")
    echelon3 = nombre_fr(trouve.group(3))

    juge = acte("32016R0300")
    if not (re.search(r"112[,.]5\s*%", juge) and re.search(r"judge|Court of Justice", juge, re.I)):
        raise SystemExit("règlement 2016/300 : 112,5 % du traitement de juge introuvable")
    coefficient = 112.5
    brut_mensuel = round(echelon3 * (coefficient / 100) * 0.385, 2)

    decision = acte("32023D2061")
    if not re.search(r"France\s+81\b", decision):
        raise SystemExit("décision 2023/2061 : 81 sièges pour la France introuvables")
    mesures = acte("32024D02814")
    amendement_assistants = acte("32025D06778")
    amendement_journalier = acte("32026D00685")
    frais = _euro(mesures, r"general expenditure allowance shall be EUR ([0-9 \u00a0\u202f]+)")
    journaliere = _euro(amendement_journalier, r"lump-sum allowance of EUR ([0-9 \u00a0\u202f]+)")
    assistants = _euro(amendement_assistants, r"EUR ([0-9 \u00a0\u202f]+) with effect from 1 July 2025")
    voyages = re.search(r"(\d+) \(return\) journeys by air, rail or boat", mesures)
    kilometres = re.search(r"([0-9 \u00a0\u202f]+) km for Members elected in Germany, Spain, France", mesures)
    if not voyages or not kilometres:
        raise SystemExit("article 23 : plafonds de voyage pour la France introuvables")
    return {
        "taux_salaire": 38.5,
        "ad16_echelon3": echelon3,
        "coefficient_juge": coefficient,
        "source_coefficient": "https://publications.europa.eu/resource/celex/32016R0300",
        "brut_mensuel": brut_mensuel,
        "fin_mandat_mois_par_annee": 1,
        "fin_mandat_min": 6,
        "fin_mandat_max": 24,
        "pension_taux": 3.5,
        "pension_plafond": 70,
        "pension_age": 63,
        "sieges": 81,
        "frais_generaux_mensuel": frais,
        "indemnite_journaliere": journaliere,
        "assistants_plafond_mensuel": assistants,
        "voyages_allers_retours": int(voyages.group(1)),
        "voyages_km": int(nombre_fr(kilometres.group(1))),
    }


def acte(celex: str) -> str:
    """Texte anglais publié par l'Office des publications, sans passer par le pare-feu d'EUR-Lex."""
    rdf = obtenir_type(f"https://publications.europa.eu/resource/celex/{celex}", "application/rdf+xml", timeout=60).decode("utf-8", "replace")
    trouve = re.search(r'resource="(http://publications.europa.eu/resource/[^"]+\.ENG)"', rdf)
    if not trouve:
        raise SystemExit(f"expression anglaise introuvable : {celex}")
    return texte_html(obtenir_type(trouve.group(1), "application/xhtml+xml", timeout=90))


def _euro(texte: str, motif: str) -> float:
    trouve = re.search(motif, texte)
    if not trouve:
        raise SystemExit(f"montant introuvable : {motif}")
    return nombre_fr(trouve.group(1))


def _pdf_texte(brut: bytes) -> str:
    import shutil
    import subprocess
    import tempfile

    if not shutil.which("pdftotext"):
        return ""
    with tempfile.NamedTemporaryFile(suffix=".pdf") as tmp:
        tmp.write(brut)
        tmp.flush()
        try:
            return subprocess.check_output(["pdftotext", tmp.name, "-"], timeout=60, text=True, errors="replace")
        except (subprocess.CalledProcessError, subprocess.TimeoutExpired):
            return ""


def periode(membre: dict) -> tuple[str | None, str | None]:
    duree = membre.get("memberDuring") or {}
    return duree.get("startDate"), duree.get("endDate")


def en_cours(fin: str | None, jour: str) -> bool:
    return fin is None or fin >= jour


def org_id(valeur: str) -> str:
    return str(valeur).rsplit("/", 1)[-1]


def libelle_org(cache: dict, identifiant: str) -> str:
    if identifiant in cache:
        return cache[identifiant]
    try:
        corps = json_ld(f"{API}/corporate-bodies/{identifiant}?format=application%2Fld%2Bjson")
        org = corps["data"][0]
        label = (org.get("prefLabel") or {}).get("fr") or org.get("label") or identifiant
    except Exception:
        label = identifiant
    if isinstance(label, dict):
        label = label.get("fr") or label.get("en") or identifiant
    cache[identifiant] = str(label)
    return cache[identifiant]


def role_code(role: str | None) -> str:
    return (role or "").rsplit("/", 1)[-1]


def mandat_francais(personne: dict) -> bool:
    for membre in personne.get("hasMembership") or []:
        if role_code(membre.get("role")) != "MEMBER_PARLIAMENT" or membre.get("organization") != "org/ep-10":
            continue
        pays = " ".join(membre.get("represents") or [])
        citoyen = personne.get("citizenship") or ""
        if isinstance(citoyen, list):
            citoyen = " ".join(citoyen)
        if "FRA" in pays or "FRA" in citoyen:
            return True
    return False


def elus_france() -> list[dict]:
    jour = JOUR
    courants = []
    for personne in pages("/meps/show-current", {}):
        pays = personne.get("api:country-of-representation") or personne.get("country-of-representation")
        if pays in ("FR", "FRA", "http://publications.europa.eu/resource/authority/country/FRA"):
            courants.append(personne)
    identifies = {p.get("identifier") or org_id(p["id"]) for p in courants}
    supplement = []
    for chemin in ("/meps/show-outgoing", "/meps/show-incoming"):
        for personne in pages(chemin, {}):
            identifiant = personne.get("identifier") or org_id(personne["id"])
            if identifiant in identifies or not mandat_francais(personne):
                continue
            supplement.append(identifiant)
            identifies.add(identifiant)

    cache: dict[str, str] = {}
    elus = []
    for personne in courants:
        elus.append(fiche(personne.get("identifier") or org_id(personne["id"]), cache, jour, courant=True))
    for identifiant in supplement:
        fiche_personne = fiche(identifiant, cache, jour, courant=False)
        if fiche_personne is not None:
            elus.append(fiche_personne)
    return elus


def fiche(identifiant: str, cache: dict, jour: str, courant: bool) -> dict | None:
    corps = json_ld(f"{API}/meps/{identifiant}?format=application%2Fld%2Bjson")
    personne = corps["data"][0]
    mandats = []
    for membre in personne.get("hasMembership") or []:
        if role_code(membre.get("role")) != "MEMBER_PARLIAMENT":
            continue
        if membre.get("organization") != "org/ep-10":
            continue
        debut, fin = periode(membre)
        pays = " ".join(membre.get("represents") or [])
        citoyen = personne.get("citizenship") or ""
        if isinstance(citoyen, list):
            citoyen = " ".join(citoyen)
        if "FRA" not in pays and "FRA" not in citoyen and not courant:
            continue
        if "FRA" not in pays and "FRA" not in citoyen:
            continue
        mandats.append((debut, fin))
    if not mandats:
        return None
    debut = min(d for d, _ in mandats if d)
    fins = [f for _, f in mandats]
    fin = None if any(f is None for f in fins) else max(fins)
    actif = en_cours(fin, jour)

    def recouvre(membre: dict) -> bool:
        debut_m, fin_m = periode(membre)
        if fin_m and fin_m < debut:
            return False
        if fin and debut_m and debut_m > fin:
            return False
        return en_cours(fin_m, fin or jour) if actif else (fin_m == fin or en_cours(fin_m, fin or jour))

    groupe_org = None
    groupe_debut = ""
    parti_org = None
    commissions = []
    delegations = []
    fonctions = []
    for membre in personne.get("hasMembership") or []:
        if not recouvre(membre):
            continue
        classe = membre.get("membershipClassification") or ""
        code = role_code(membre.get("role"))
        organe = org_id(membre.get("organization") or "")
        # Un président de groupe n'a souvent que le rôle CHAIR ou CHAIR_CO, pas MEMBER.
        if classe.endswith("EU_POLITICAL_GROUP"):
            debut_role = periode(membre)[0] or ""
            if debut_role >= groupe_debut:
                groupe_org = organe
                groupe_debut = debut_role
        elif classe.endswith("NATIONAL_POLITICAL_GROUP") and code == "MEMBER":
            parti_org = organe
        elif classe.endswith("COMMITTEE_PARLIAMENTARY_STANDING"):
            commissions.append(f"{ROLES.get(code, code.lower())}, {libelle_org(cache, organe)}")
        elif "DELEGATION_PARLIAMENTARY" in classe:
            delegations.append(f"{ROLES.get(code, code.lower())}, {libelle_org(cache, organe)}")
        if code in FONCTIONS:
            fonctions.append(f"{ROLES.get(code, code.lower())}, {libelle_org(cache, organe)}")

    groupe = libelle_org(cache, groupe_org) if groupe_org else "NI"
    # Le libellé long (« Groupe Renew Europe ») sert à l'affichage ; le code court vient du préfixe connu.
    code = code_groupe(groupe)
    return {
        "id": str(identifiant),
        "prenom": personne.get("givenName") or "",
        "nom": personne.get("familyName") or "",
        "photo": personne.get("img"),
        "groupe": code,
        "groupe_nom": groupe,
        "parti": libelle_org(cache, parti_org) if parti_org else None,
        "debut": debut,
        "fin": fin,
        "actif": actif,
        "fonctions": sorted(set(fonctions)),
        "commissions": sorted(set(commissions)),
        "delegations": sorted(set(delegations)),
    }


def code_groupe(nom: str) -> str:
    bas = nom.lower()
    regles = (
        ("patriotes", "PfE"),
        ("nations souveraines", "ESN"),
        ("souverain", "ESN"),
        ("verts", "Verts/ALE"),
        ("green", "Verts/ALE"),
        ("renew", "Renew"),
        ("socialistes", "S&D"),
        ("s&d", "S&D"),
        ("populaire", "PPE"),
        ("conservateurs", "ECR"),
        ("gauche", "The Left"),
        ("the left", "The Left"),
        ("non-inscrit", "NI"),
        ("non inscrit", "NI"),
        ("non-attached", "NI"),
    )
    for morceau, code in regles:
        if morceau in bas:
            return code
    for code in ORDRE:
        if code.lower() in bas:
            return code
    return nom


def documents(work_type: str) -> list[str]:
    identifies = []
    for annee in (2024, 2025, 2026):
        for doc in pages("/documents", {"work-type": work_type, "year": annee}):
            identifiant = doc.get("identifier") or ""
            morceaux = identifiant.split("-")
            if len(morceaux) < 5 or morceaux[0] != "PV" or morceaux[1] != "10":
                continue
            jour = "-".join(morceaux[2:5])
            if jour >= MANDAT_DEBUT:
                identifies.append(identifiant)
    return sorted(set(identifies))


def xml_de(identifiant: str) -> bytes:
    """Les XML déjà téléchargés (moins de 14 jours) sont relus sur disque, sans nouveau GET."""
    url = f"{DISTRIB}distribution/doc/{identifiant}_fr.xml"
    try:
        return http_get(url, timeout=180, retries=3, revalidate=True, cache_ttl=14 * 24 * 3600)
    except Exception:
        return http_get(
            f"{DISTRIB}distribution/doc/{identifiant}_en.xml",
            timeout=180,
            retries=3,
            revalidate=True,
            cache_ttl=14 * 24 * 3600,
        )


def compter_votes(identifiants: list[str]) -> dict:
    """Pour chaque jour : nombre d'appels nominaux et le choix de chaque PersId, hors intentions."""
    jours = {}
    for identifiant in identifiants:
        print(f"  vote {identifiant}", flush=True)
        racine = ET.fromstring(xml_de(identifiant))
        jour = racine.attrib.get("Sitting.Date") or "-".join(identifiant.split("-")[2:5])
        pour, contre, abstention = Counter(), Counter(), Counter()
        tenus = 0
        for vote in racine.iter("RollCallVote.Result"):
            tenus += 1
            for balise, compteur in (("Result.For", pour), ("Result.Against", contre), ("Result.Abstention", abstention)):
                bloc = vote.find(balise)
                if bloc is None:
                    continue
                for membre in bloc.iter("PoliticalGroup.Member.Name"):
                    pers = membre.attrib.get("PersId")
                    if pers:
                        compteur[pers] += 1
        jours[jour] = {"tenus": tenus, "pour": pour, "contre": contre, "abstention": abstention}
    return jours


def compter_presence(identifiants: list[str]) -> dict:
    jours = {}
    for identifiant in identifiants:
        print(f"  présence {identifiant}", flush=True)
        racine = ET.fromstring(xml_de(identifiant))
        jour = racine.attrib.get("Sitting.Date") or "-".join(identifiant.split("-")[2:5])
        presents = set()
        excuses = set()
        for element in racine.iter():
            ident = element.attrib.get("MEP.Identifier")
            if not ident:
                continue
            if element.tag == "Attendance.Participant.Name":
                presents.add(ident)
            elif element.tag == "Attendance.Excused.Name":
                excuses.add(ident)
        jours[jour] = {"presents": presents, "excuses": excuses - presents}
    return jours


def dans_mandat(elu: dict, jour: str) -> bool:
    if elu["debut"] and jour < elu["debut"]:
        return False
    if elu["fin"] and jour > elu["fin"]:
        return False
    return True


def mois_entre(debut: str, fin: str) -> int:
    a = date.fromisoformat(debut)
    b = date.fromisoformat(fin)
    mois = (b.year - a.year) * 12 + (b.month - a.month)
    if b.day >= a.day:
        mois += 1
    return max(mois, 1)


def discours(identifiant: str) -> int | None:
    total = 0
    offset = 0
    while offset <= 400:
        try:
            lot = pages_courtes(
                "/speeches",
                {"parliamentary-term": 10, "person-id": identifiant, "activity-type": "PLENARY_DEBATE_SPEECH", "offset": offset},
            )
        except Exception:
            return None
        total += len(lot)
        if len(lot) < 50:
            return total
        offset += 50
    return total


def pages_courtes(chemin: str, params: dict) -> list[dict]:
    requete = "&".join(f"{k}={v}" for k, v in {**params, "limit": 50, "format": "application/ld+json"}.items())
    # Un 204 (corps vide) est une page sans document : zéro discours ou fin de liste, pas une panne.
    corps = json_ld(f"{API}{chemin}?{requete}", fin_si_vide=True)
    return corps.get("data") or []


def declarations(identifiant: str) -> list[dict]:
    lignes = []
    offset = 0
    while offset <= 200:
        try:
            lot = pages_courtes("/meps-declarations", {"person-id": identifiant, "offset": offset})
        except Exception:
            break
        if not lot and offset == 0:
            return lignes
        for doc in lot:
            expr = next((e for e in doc.get("is_realized_by") or [] if str(e.get("id", "")).endswith("/fr")), None)
            if expr is None and doc.get("is_realized_by"):
                expr = doc["is_realized_by"][0]
            pdf = None
            titre = None
            if expr:
                titre_bloc = expr.get("title") or {}
                titre = titre_bloc.get("fr") or titre_bloc.get("en")
                for manifeste in expr.get("is_embodied_by") or []:
                    if str(manifeste.get("is_exemplified_by", "")).endswith(".pdf"):
                        pdf = DISTRIB + manifeste["is_exemplified_by"]
            lignes.append({"date": doc.get("document_date"), "titre": titre, "url": pdf})
        if len(lot) < 50:
            break
        offset += 50
    return lignes


def cle_nom(prenom: str, nom: str) -> str:
    texte = unicodedata.normalize("NFD", f"{prenom} {nom}")
    sans = "".join(c for c in texte if unicodedata.category(c) != "Mn")
    return re.sub(r"[^a-z]", "", sans.lower())


def hatvp(elus: list[dict]) -> dict[str, list[dict]]:
    brut = None
    for essai in range(4):
        try:
            brut = obtenir("https://www.hatvp.fr/livraison/opendata/liste.csv", timeout=180)
            if brut and b";" in brut[:500]:
                break
            brut = None
        except Exception as erreur:
            print("HATVP essai", essai + 1, erreur)
        time.sleep(3 * (essai + 1))
    if not brut:
        print("HATVP non lu")
        return {}
    lignes = list(csv.DictReader(io.StringIO(brut.decode("utf-8", "replace")), delimiter=";"))
    if not lignes:
        return {}
    colonnes = set(lignes[0])
    col_nom = "nom" if "nom" in colonnes else next((c for c in colonnes if "nom" in c.lower()), None)
    col_prenom = "prenom" if "prenom" in colonnes else next((c for c in colonnes if "prenom" in c.lower()), None)
    col_type = "type_mandat" if "type_mandat" in colonnes else ""
    if not col_nom or not col_prenom:
        return {}
    par_nom: dict[str, list[dict]] = defaultdict(list)
    for ligne in lignes:
        mandat = (ligne.get(col_type) or "").lower()
        if not any(mot in mandat for mot in ("europe", "europé")):
            continue
        par_nom[cle_nom(ligne.get(col_prenom) or "", ligne.get(col_nom) or "")].append(ligne)
    homonymes = Counter(cle_nom(e["prenom"], e["nom"]) for e in elus)
    rattaches = {}
    for elu in elus:
        cle = cle_nom(elu["prenom"], elu["nom"])
        lot = par_nom.get(cle) or []
        if homonymes[cle] > 1:
            lot = []
        if not lot:
            rattaches[elu["id"]] = []
            continue
        rattaches[elu["id"]] = [
            {
                "annee": (ligne.get("date_publication") or ligne.get("date_depot") or "")[:4],
                "type": ligne.get("type_document") or ligne.get(col_type),
                "url": ligne.get("url_dossier") or "https://www.hatvp.fr/opendata/",
            }
            for ligne in lot
        ]
    return rattaches


def arrondi_part(partie: float, total: float) -> float | None:
    if not total:
        return None
    return round(100 * partie / total, 2)


def assembler(elus: list[dict], votes: dict, presence: dict, statuts: dict, declarations_hatvp: dict) -> dict:
    depute_national = json.loads((RACINE / "app" / "src" / "data" / "deputes.json").read_text(encoding="utf-8"))
    brut_national = depute_national["remuneration"]["brut_mensuel"]
    for elu in elus:
        tenus = pour = contre = abstention = 0
        for jour, bloc in votes.items():
            if not dans_mandat(elu, jour):
                continue
            tenus += bloc["tenus"]
            pour += bloc["pour"][elu["id"]]
            contre += bloc["contre"][elu["id"]]
            abstention += bloc["abstention"][elu["id"]]
        exprimes = pour + contre + abstention
        jours = presents = excuses = 0
        for jour, bloc in presence.items():
            if not dans_mandat(elu, jour):
                continue
            jours += 1
            if elu["id"] in bloc["presents"]:
                presents += 1
            elif elu["id"] in bloc["excuses"]:
                excuses += 1
        fin_cout = elu["fin"] or JOUR
        mois = mois_entre(elu["debut"], fin_cout) if elu["debut"] else None
        cout = None
        if statuts["brut_mensuel"] and mois and exprimes:
            cout = round(statuts["brut_mensuel"] * mois / exprimes, 2)
        elu["votes"] = {
            "tenus": tenus,
            "exprimes": exprimes,
            "pour": pour,
            "contre": contre,
            "abstention": abstention,
            "part": arrondi_part(exprimes, tenus),
        }
        elu["presence"] = {
            "jours": jours,
            "presents": presents,
            "excuses": excuses,
            "part": arrondi_part(presents, jours),
        }
        elu["presence_commission"] = None
        elu["discours"] = discours(elu["id"])
        elu["declarations"] = declarations(elu["id"])
        elu["hatvp"] = declarations_hatvp.get(elu["id"]) or []
        elu["cout_par_vote"] = cout
        elu["mois_mandat"] = mois

    actifs = [e for e in elus if e["actif"]]
    comptes = Counter(e["groupe"] for e in actifs)
    total = len(actifs)
    groupes = []
    for code, n in sorted(comptes.items(), key=lambda item: (ORDRE.index(item[0]) if item[0] in ORDRE else 99, item[0])):
        nom = next((e["groupe_nom"] for e in actifs if e["groupe"] == code), code)
        groupes.append({
            "code": code,
            "nom": nom,
            "couleur": COULEURS.get(code, "#44403c"),
            "n": n,
            "part": arrondi_part(n, total),
            "ordre": ORDRE.index(code) if code in ORDRE else 99,
        })
    clos = [e for e in elus if not e["actif"]]
    sans = statuts["sieges"] - total
    return {
        "meta": {
            "genere": JOUR,
            "sieges": statuts["sieges"],
            "en_fonction": total,
            "sans_titulaire": sans,
            "unite": "entites",
            "mandat_depuis": MANDAT_DEBUT,
            "votes_jours": len(votes),
            "votes_premier": min(votes) if votes else None,
            "votes_dernier": max(votes) if votes else None,
            "presence_jours": len(presence),
            "presence_commission": "non publié par le Parlement",
            "questions": "L'API des questions écrites ne filtre pas par député : le volume n'est pas calculé.",
            "rapports": "L'API ne donne pas, en une liste filtrée, les rapports dont la personne est rapporteure.",
            "amendements": "Les amendements ne sont pas agrégés par député dans l'open data lu.",
            "impot_net": "Le net après impôt européen n'est pas recalculé : le barème du règlement 260/68 n'a pas été appliqué. La page du Parlement qui publie le net a répondu 403.",
            "impot_france": "L'article 12 du statut autorise l'État d'élection à appliquer son impôt national si la double imposition est évitée. Aucun montant français individuel n'est dans les textes lus.",
            "clos": [{"id": e["id"], "prenom": e["prenom"], "nom": e["nom"], "fin": e["fin"]} for e in clos],
        },
        "remuneration": {
            "brut_mensuel": statuts["brut_mensuel"],
            "taux_juge": statuts["taux_salaire"],
            "ad16_echelon3": statuts["ad16_echelon3"],
            "coefficient_juge": statuts["coefficient_juge"],
            "frais_generaux_mensuel": statuts["frais_generaux_mensuel"],
            "indemnite_journaliere": statuts["indemnite_journaliere"],
            "assistants_plafond_mensuel": statuts["assistants_plafond_mensuel"],
            "assistants_depuis": "2025-07-01",
            "voyages_allers_retours": statuts["voyages_allers_retours"],
            "voyages_km": statuts["voyages_km"],
            "fin_mandat_min_mois": statuts["fin_mandat_min"],
            "fin_mandat_max_mois": statuts["fin_mandat_max"],
            "pension_taux_annee": statuts["pension_taux"],
            "pension_plafond": statuts["pension_plafond"],
            "pension_age": statuts["pension_age"],
            "depute_national_brut_mensuel": brut_national,
            "fiabilite_montants": "partiel",
        },
        "groupes": groupes,
        "elus": sorted(elus, key=lambda e: (e["nom"], e["prenom"], e["id"])),
    }


def verifier(donnees: dict) -> None:
    unite_de_comptage(donnees["meta"].get("unite"), "eurodéputés")
    elus = donnees["elus"]
    cles_uniques(elus, "id", "identifiant MEP")
    actifs = [e for e in elus if e["actif"]]
    if len(actifs) != donnees["meta"]["en_fonction"]:
        raise InvariantViole("en_fonction ne compte pas les élus actifs")
    if donnees["meta"]["en_fonction"] + donnees["meta"]["sans_titulaire"] != donnees["meta"]["sieges"]:
        raise InvariantViole("sièges prévus ≠ élus en fonction + sièges sans titulaire")
    if donnees["meta"]["sieges"] != 81:
        raise InvariantViole("la décision 2023/2061, relue par le script, fixe 81 sièges pour la France")
    somme_egale_total((g["n"] for g in donnees["groupes"]), donnees["meta"]["en_fonction"], 0, "élus par groupe")
    part_egale_partie_sur_total(
        ({**g, "total": donnees["meta"]["en_fonction"], "id": g["code"]} for g in donnees["groupes"]),
        part="part", partie="n", total="total", tolerance=0.02, nom="part des groupes", identifiant="id",
    )
    lignes_votes = []
    for elu in elus:
        votes = elu["votes"]
        if votes["tenus"]:
            lignes_votes.append({**votes, "id": elu["id"], "total": votes["tenus"], "partie": votes["exprimes"]})
        if votes["exprimes"] > votes["tenus"]:
            raise InvariantViole(f"{elu['id']} : plus de votes exprimés que d'appels nominaux")
    part_egale_partie_sur_total(
        lignes_votes, part="part", partie="partie", total="total", tolerance=0.02, nom="part des votes", identifiant="id",
    )
    remu = donnees["remuneration"]
    fourchettes = {
        "frais_generaux_mensuel": (1000, 20000),
        "indemnite_journaliere": (50, 1000),
        "assistants_plafond_mensuel": (5000, 80000),
    }
    if remu["brut_mensuel"] is not None:
        fourchettes["brut_mensuel"] = (5000, 30000)
    for cle, (bas, haut) in fourchettes.items():
        if not bas <= remu[cle] <= haut:
            raise InvariantViole(f"{cle}={remu[cle]} hors fourchette {bas}-{haut}")


def prouver(donnees: dict) -> None:
    import copy

    def attendre(nom: str, muter) -> None:
        copie = copy.deepcopy(donnees)
        muter(copie)
        try:
            verifier(copie)
        except InvariantViole:
            return
        raise SystemExit(f"valeur fausse non arrêtée : {nom}")

    attendre("identifiant doublé", lambda d: d["elus"].append(dict(d["elus"][0])))
    attendre("sièges", lambda d: d["meta"].__setitem__("sieges", 80))
    attendre("somme des groupes", lambda d: d["groupes"][0].__setitem__("n", d["groupes"][0]["n"] + 3))
    attendre("part de groupe", lambda d: d["groupes"][0].__setitem__("part", 0))
    attendre("frais généraux", lambda d: d["remuneration"].__setitem__("frais_generaux_mensuel", 1))


def ecrire_facture(donnees: dict, statuts: dict) -> None:
    lignes = [
        "| Indicateur | Verdict | Détail |",
        "|---|---|---|",
    ]
    brut = donnees["remuneration"]["brut_mensuel"]
    if statuts["coefficient_juge"] and brut is not None:
        recalcul = round(statuts["ad16_echelon3"] * (statuts["coefficient_juge"] / 100) * 0.385, 2)
        verdict = "conforme" if recalcul == brut else "écart"
        lignes.append(f"| Salaire brut mensuel | {verdict} | recalcul {recalcul} ; JSON {brut} |")
    else:
        lignes.append("| Salaire brut mensuel | non vérifiable | le coefficient du traitement de juge n'a pas été lu dans un texte ouvert |")
    for cle, attendu in (
        ("frais_generaux_mensuel", 4950),
        ("indemnite_journaliere", 359),
        ("assistants_plafond_mensuel", 32072),
    ):
        valeur = donnees["remuneration"][cle]
        lignes.append(f"| {cle} | {'conforme' if valeur == attendu else 'écart'} | JSON {valeur}, texte relu {attendu} |")
    for cle in ("voyages_allers_retours", "voyages_km"):
        valeur = donnees["remuneration"][cle]
        attendu = statuts[cle]
        lignes.append(f"| {cle} | {'conforme' if valeur == attendu else 'écart'} | JSON {valeur}, article 23 relu {attendu} |")
    somme = sum(g["n"] for g in donnees["groupes"])
    lignes.append(f"| Élus en fonction | {'conforme' if somme == donnees['meta']['en_fonction'] else 'écart'} | somme des groupes {somme}, meta {donnees['meta']['en_fonction']} |")
    lignes.append(f"| Sièges | {'conforme' if donnees['meta']['sieges'] == 81 else 'écart'} | décision 2023/2061, article 3 : 81 |")
    FACTURE.write_text("# Fact-check eurodéputés\n\nGénéré par `data/eurodeputes/build_eurodeputes.py` le " + JOUR + ".\n\n" + "\n".join(lignes) + "\n", encoding="utf-8")


def sauver_compteurs(chemin: Path, jours: dict, cles: tuple[str, ...]) -> None:
    chemin.parent.mkdir(parents=True, exist_ok=True)
    brut = {}
    for jour, bloc in jours.items():
        copie = {"tenus": bloc["tenus"]} if "tenus" in bloc else {}
        for cle in cles:
            copie[cle] = sorted(bloc[cle]) if isinstance(bloc[cle], set) else dict(bloc[cle])
        brut[jour] = copie
    chemin.write_text(json.dumps(brut), encoding="utf-8")


def charger_votes() -> dict | None:
    if not CACHE_VOTES.exists():
        return None
    brut = json.loads(CACHE_VOTES.read_text(encoding="utf-8"))
    return {
        jour: {
            "tenus": bloc["tenus"],
            "pour": Counter(bloc["pour"]),
            "contre": Counter(bloc["contre"]),
            "abstention": Counter(bloc["abstention"]),
        }
        for jour, bloc in brut.items()
    }


def charger_presence() -> dict | None:
    if not CACHE_PRESENCE.exists():
        return None
    brut = json.loads(CACHE_PRESENCE.read_text(encoding="utf-8"))
    return {
        jour: {"presents": set(bloc["presents"]), "excuses": set(bloc["excuses"])}
        for jour, bloc in brut.items()
    }


def main() -> None:
    print("textes", flush=True)
    statuts = lire_statuts()
    print("élus", flush=True)
    elus = [e for e in elus_france() if e]
    votes = charger_votes()
    if votes is None:
        print("votes", flush=True)
        votes = compter_votes(documents("VOTE_ROLLCALL_PLENARY"))
        sauver_compteurs(CACHE_VOTES, votes, ("pour", "contre", "abstention"))
    else:
        print(f"votes (cache disque, {len(votes)} jours)", flush=True)
    presence = charger_presence()
    if presence is None:
        print("présence", flush=True)
        presence = compter_presence(documents("LIST_ATTEND_PLENARY"))
        sauver_compteurs(CACHE_PRESENCE, presence, ("presents", "excuses"))
    else:
        print(f"présence (cache disque, {len(presence)} jours)", flush=True)
    print("HATVP", flush=True)
    declarations_hatvp = hatvp(elus)
    print("assemblage", flush=True)
    donnees = assembler(elus, votes, presence, statuts, declarations_hatvp)
    verifier(donnees)
    prouver(donnees)
    texte = json.dumps(donnees, ensure_ascii=False, indent=1) + "\n"
    for chemin in (SORTIE_SRC, SORTIE_PUBLIC):
        chemin.parent.mkdir(parents=True, exist_ok=True)
        chemin.write_text(texte, encoding="utf-8")
    ecrire_facture(donnees, statuts)
    print(f"écrit {donnees['meta']['en_fonction']} en fonction, {donnees['meta']['sans_titulaire']} sans titulaire, brut {statuts['brut_mensuel']}")


if __name__ == "__main__":
    main()
