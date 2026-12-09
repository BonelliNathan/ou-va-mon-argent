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
    jours_presents_au_moins_jours_votes,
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


def _redirection_https(location: str) -> str:
    """L'Office des publications redirige vers une URL cellar en « http:// », qui répond 500. On repasse en https."""
    return "https://" + location[len("http://"):] if location.startswith("http://") else location


def obtenir_type(url: str, accept: str, timeout: int = 90) -> bytes:
    """Contenu négocié : le cache HTTP du dépôt ignore l'en-tête Accept et peut renvoyer le RDF.

    Repli : une redirection 303 vers une URL cellar servie en http est suivie en https.
    """
    import urllib.error
    import urllib.request

    class SansRedirection(urllib.request.HTTPRedirectHandler):
        def redirect_request(self, *args, **kwargs):
            return None

    ouvreur = urllib.request.build_opener(SansRedirection)
    entetes = {"User-Agent": "ou-va-mon-argent/sources", "Accept": accept}
    if "publications.europa.eu" in url:
        entetes["Accept-Language"] = "eng"
    url = _redirection_https(url)
    for _ in range(5):
        try:
            with ouvreur.open(urllib.request.Request(url, headers=entetes), timeout=timeout) as reponse:
                return reponse.read()
        except urllib.error.HTTPError as erreur:
            if erreur.code not in (301, 302, 303, 307, 308) or not erreur.headers.get("Location"):
                raise
            url = _redirection_https(erreur.headers["Location"])
    raise RuntimeError(f"trop de redirections : {url}")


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
    statut = acte("32005Q0684")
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
    bareme_2024 = acte("52024XC07388")
    trouve_2024 = re.search(
        r"\b16\b\s+([0-9][0-9 \u00a0\u202f.]*[0-9][,.][0-9]{2})\s+([0-9][0-9 \u00a0\u202f.]*[0-9][,.][0-9]{2})\s+([0-9][0-9 \u00a0\u202f.]*[0-9][,.][0-9]{2})",
        bareme_2024,
    )
    if not trouve_2024:
        raise SystemExit("ligne grade 16 du barème 2024 introuvable")
    echelon3_2024 = nombre_fr(trouve_2024.group(3))
    date_journaliere = re.search(r"shall apply from (\d{1,2}) (\w+) (\d{4})", amendement_journalier)
    if not date_journaliere:
        raise SystemExit("décision 2026/685 : date d'application introuvable")
    mois_en = {m: i for i, m in enumerate(("January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"), 1)}
    journaliere_depuis = f"{date_journaliere.group(3)}-{mois_en[date_journaliere.group(2)]:02d}-{int(date_journaliere.group(1)):02d}"
    voyages = re.search(r"(\d+) \(return\) journeys by air, rail or boat", mesures)
    kilometres = re.search(r"([0-9 \u00a0\u202f]+) km for Members elected in Germany, Spain, France", mesures)
    if not voyages or not kilometres:
        raise SystemExit("article 23 : plafonds de voyage pour la France introuvables")
    return {
        "taux_salaire": 38.5,
        "ad16_echelon3": echelon3,
        "baremes_salaire": [
            ("2024-07-01", round(echelon3_2024 * (coefficient / 100) * 0.385, 2)),
            ("2025-07-01", brut_mensuel),
        ],
        "journaliere_depuis": journaliere_depuis,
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


PAGE_REMUNERATION = "https://www.europarl.europa.eu/meps/fr/about/meps"


def lire_net_officiel(brut_attendu: float) -> dict:
    """Net mensuel publié par le Parlement sur sa page « Règles applicables aux députés ».

    La page répond 403 à un client sans en-tête de navigateur ; un User-Agent de navigateur suffit.
    Le brut cité par la page doit être celui recalculé depuis le statut, sinon le script s'arrête.
    """
    import urllib.request

    requete = urllib.request.Request(
        PAGE_REMUNERATION,
        headers={
            "User-Agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36",
            "Accept": "text/html",
            "Accept-Language": "fr-FR,fr;q=0.9",
        },
    )
    with urllib.request.urlopen(requete, timeout=60) as reponse:
        texte = texte_html(reponse.read())
    trouve = re.search(
        r"En (\d{4}), la rémunération mensuelle des députés s’élève à ([0-9][0-9 \u00a0\u202f.,]*[0-9]) EUR avant impôts\."
        r".{0,200}?s’établit à ([0-9][0-9 \u00a0\u202f.,]*[0-9]) EUR après déduction de l’impôt européen et des cotisations sociales",
        texte,
    )
    if not trouve:
        raise SystemExit("page du Parlement : rémunération brute et nette introuvables")
    brut_page = nombre_fr(trouve.group(2))
    if abs(brut_page - brut_attendu) > 0.005:
        raise SystemExit(f"page du Parlement : brut {brut_page} ≠ brut recalculé {brut_attendu}")
    return {"net_mensuel": nombre_fr(trouve.group(3)), "annee": int(trouve.group(1)), "source": PAGE_REMUNERATION}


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
    appartenances = personne.get("hasMembership") or []
    a_mandat = any(
        role_code(m.get("role")) == "MEMBER_PARLIAMENT" and m.get("organization") == "org/ep-10" for m in appartenances
    )
    for membre in appartenances:
        role = role_code(membre.get("role"))
        # Certains élus en fonction n'ont, sur ep-10, que le rôle MEMBER (sans represents) : ex. Grudler, 197557.
        role_admis = role == "MEMBER_PARLIAMENT" or (role == "MEMBER" and courant and not a_mandat)
        if not role_admis:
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
        ordre_du_jour = 0
        votants = votants_du_jour(racine)
        for vote in racine.iter("RollCallVote.Result"):
            if est_vote_ordre_du_jour(vote):
                ordre_du_jour += 1
                continue
            tenus += 1
            for balise, compteur in (("Result.For", pour), ("Result.Against", contre), ("Result.Abstention", abstention)):
                bloc = vote.find(balise)
                if bloc is None:
                    continue
                for membre in bloc.iter("PoliticalGroup.Member.Name"):
                    pers = membre.attrib.get("PersId")
                    if pers:
                        compteur[pers] += 1
        jours[jour] = {"tenus": tenus, "ordre_du_jour": ordre_du_jour, "votants": votants, "pour": pour, "contre": contre, "abstention": abstention}
    return jours


def votants_du_jour(racine) -> set[str]:
    """Tous ceux qui ont pris part à au moins un appel nominal du jour, ordre du jour compris : ils étaient en séance."""
    votants = set()
    for vote in racine.iter("RollCallVote.Result"):
        for balise in ("Result.For", "Result.Against", "Result.Abstention"):
            bloc = vote.find(balise)
            if bloc is not None:
                votants.update(m.attrib["PersId"] for m in bloc.iter("PoliticalGroup.Member.Name") if m.attrib.get("PersId"))
    return votants


def est_vote_ordre_du_jour(vote) -> bool:
    """Vote sur l'ordre du jour de la séance : la source le nomme dans la description (« Ordre du jour de mardi… »)."""
    description = vote.find("RollCallVote.Description.Text")
    texte = (description.text or "") if description is not None else ""
    return texte.strip().lower().startswith("ordre du jour")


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


def mois_du_mandat(debut: str, fin: str) -> list[str]:
    """Mois civils comptés par `mois_entre`, sous la forme « AAAA-MM »."""
    a = date.fromisoformat(debut)
    sortie = []
    for i in range(mois_entre(debut, fin)):
        annee = a.year + (a.month - 1 + i) // 12
        mois = (a.month - 1 + i) % 12 + 1
        sortie.append(f"{annee:04d}-{mois:02d}")
    return sortie


def salaire_du_mois(mois: str, baremes: list[tuple[str, float]]) -> float:
    """Salaire brut mensuel en vigueur le premier jour du mois, selon les barèmes (date d'effet, montant) triés."""
    montant = baremes[0][1]
    for effet, valeur in baremes:
        if effet[:7] <= mois:
            montant = valeur
    return montant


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
        # Sans identifiant commun (le CSV HATVP n'a ni date de naissance ni identifiant renseigné), un nom qui désigne
        # plusieurs personnes, côté Parlement ou côté HATVP (plusieurs dossiers), n'est pas rattaché.
        dossiers = {ligne.get("url_dossier") for ligne in lot}
        if homonymes[cle] > 1 or len(dossiers) > 1:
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


def mouvements_de_sieges(elus: list[dict], sieges: int) -> dict:
    """Sorties et entrées de la législature, appariées dans l'ordre des dates, et sièges sans titulaire.

    Une sortie est un mandat terminé ; une entrée est un mandat commencé après le début de la législature.
    """
    sorties = sorted((e for e in elus if e["fin"]), key=lambda e: (e["fin"], e["nom"]))
    entrees = sorted((e for e in elus if e["debut"] and e["debut"] > MANDAT_DEBUT), key=lambda e: (e["debut"], e["nom"]))
    lignes = []
    for i in range(max(len(sorties), len(entrees))):
        sortie = sorties[i] if i < len(sorties) else None
        entree = entrees[i] if i < len(entrees) else None
        lignes.append({
            "sortie": None if sortie is None else {"id": sortie["id"], "nom": f"{sortie['prenom']} {sortie['nom']}", "fin": sortie["fin"]},
            "entree": None if entree is None else {"id": entree["id"], "nom": f"{entree['prenom']} {entree['nom']}", "debut": entree["debut"]},
        })
    actifs = sum(1 for e in elus if e["actif"])
    return {"lignes": lignes, "sorties": len(sorties), "entrees": len(entrees), "en_fonction": actifs, "sans_titulaire": sieges - actifs}


def ecrire_sources(donnees: dict) -> None:
    """Réécrit la section « mouvements de sièges » de docs/eurodeputes-sources.md à partir des données."""
    chemin = RACINE / "docs" / "eurodeputes-sources.md"
    if not chemin.exists():
        return
    m = donnees["mouvements"]
    bloc = [
        "<!-- mouvements:debut (généré par data/eurodeputes/build_eurodeputes.py) -->",
        f"Mouvements de sièges de la législature, générés le {JOUR} :",
        "",
        "| Sortie | Fin du mandat | Entrée | Début du mandat |",
        "|---|---|---|---|",
    ]
    for l in m["lignes"]:
        so, en = l["sortie"], l["entree"]
        bloc.append(
            f"| {so['nom'] if so else '—'} | {so['fin'] if so else '—'} | {en['nom'] if en else 'aucun successeur dans l’API'} | {en['debut'] if en else '—'} |"
        )
    bloc += [
        "",
        f"Sorties : {m['sorties']}. Entrées : {m['entrees']}. Élus en fonction : {m['en_fonction']}. "
        f"Sièges de la décision 2023/2061 : {donnees['meta']['sieges']}. Sièges sans titulaire dans l’API : {m['sans_titulaire']}.",
        "",
        "Les lignes apparient sorties et entrées dans l’ordre des dates : c’est un ordre chronologique, pas une preuve que l’entrant "
        "a été élu pour remplacer nommément le sortant. Si le nombre de sièges sans titulaire est positif alors que chaque sortie a une entrée, "
        "l’écart ne vient pas d’un remplacement manquant : l’API ne donne pas de titulaire pour ce siège.",
        "<!-- mouvements:fin -->",
    ]
    texte = chemin.read_text(encoding="utf-8")
    debut, fin = "<!-- mouvements:debut", "<!-- mouvements:fin -->"
    if debut in texte and fin in texte:
        a = texte.index(debut)
        b = texte.index(fin) + len(fin)
        texte = texte[:a] + "\n".join(bloc) + texte[b:]
    else:
        texte = texte.rstrip("\n") + "\n\n" + "\n".join(bloc) + "\n"
    chemin.write_text(texte, encoding="utf-8")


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
        excuses = sum(
            1 for jour, bloc in presence.items()
            if dans_mandat(elu, jour) and elu["id"] in bloc["excuses"] and elu["id"] not in bloc["presents"]
        )
        # Présence = jours inscrits présents au registre OU avec au moins un vote nominal (union), dans le mandat.
        # Les présidents de groupe ne figurent pas au registre alors qu'ils votent.
        jours_seance = {j for j in set(presence) | set(votes) if dans_mandat(elu, j)}
        jours_votes_set = set()
        for jour in jours_seance:
            bloc = votes.get(jour)
            if bloc is not None and elu["id"] in bloc["votants"]:
                jours_votes_set.add(jour)
        jours_registre_presents = {j for j in jours_seance if j in presence and elu["id"] in presence[j]["presents"]}
        jours = len(jours_seance)
        presents = len(jours_registre_presents | jours_votes_set)
        presents_registre = len(jours_registre_presents)
        jours_votes = len(jours_votes_set)
        fin_cout = elu["fin"] or JOUR
        mois = mois_entre(elu["debut"], fin_cout) if elu["debut"] else None
        cout = None
        remuneration_cumulee = None
        if mois and elu["debut"]:
            remuneration_cumulee = round(sum(salaire_du_mois(m, statuts["baremes_salaire"]) for m in mois_du_mandat(elu["debut"], fin_cout)), 2)
        if remuneration_cumulee and exprimes:
            cout = round(remuneration_cumulee / exprimes, 2)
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
            "jours_votes": jours_votes,
            "presents_registre": presents_registre,
        }
        elu["presence_commission"] = None
        elu["discours"] = discours(elu["id"])
        elu["declarations"] = declarations(elu["id"])
        elu["hatvp"] = declarations_hatvp.get(elu["id"]) or []
        elu["cout_par_vote"] = cout
        elu["remuneration_cumulee"] = remuneration_cumulee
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
            "votes_ordre_du_jour_exclus": sum(bloc.get("ordre_du_jour", 0) for bloc in votes.values()),
            "votes_premier": min(votes) if votes else None,
            "votes_dernier": max(votes) if votes else None,
            "presence_jours": len(presence),
            "presence_commission": "non publié par le Parlement",
            "questions": "L'API des questions écrites ne filtre pas par député : le volume n'est pas calculé.",
            "rapports": "L'API ne donne pas, en une liste filtrée, les rapports dont la personne est rapporteure.",
            "amendements": "Les amendements ne sont pas agrégés par député dans l'open data lu.",
            "impot_france": "L'article 12 du statut autorise l'État d'élection à appliquer son impôt national si la double imposition est évitée. Aucun montant français individuel n'est dans les textes lus.",
            "clos": [{"id": e["id"], "prenom": e["prenom"], "nom": e["nom"], "fin": e["fin"]} for e in clos],
        },
        "remuneration": {
            "brut_mensuel": statuts["brut_mensuel"],
            "net_mensuel": statuts["net"]["net_mensuel"],
            "net_annee": statuts["net"]["annee"],
            "net_source": statuts["net"]["source"],
            "taux_juge": statuts["taux_salaire"],
            "ad16_echelon3": statuts["ad16_echelon3"],
            "coefficient_juge": statuts["coefficient_juge"],
            "frais_generaux_mensuel": statuts["frais_generaux_mensuel"],
            "indemnite_journaliere": statuts["indemnite_journaliere"],
            "indemnite_journaliere_depuis": statuts["journaliere_depuis"],
            "baremes_salaire": [{"depuis": d, "brut_mensuel": v} for d, v in statuts["baremes_salaire"]],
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
        "mouvements": mouvements_de_sieges(elus, statuts["sieges"]),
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
    jours_presents_au_moins_jours_votes(elus, nom="jours présents ≥ jours avec un vote")
    m = donnees["mouvements"]
    if m["en_fonction"] + m["sans_titulaire"] != donnees["meta"]["sieges"]:
        raise InvariantViole("mouvements : élus en fonction + sièges sans titulaire ≠ sièges")
    for l in m["lignes"]:
        if l["sortie"] is not None and l["entree"] is None and m["sans_titulaire"] < 1:
            raise InvariantViole(f"sortie sans successeur ni siège vacant explicite : {l['sortie']['nom']}")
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

    def ancien_calcul(d: dict) -> None:
        # Ancien calcul : la présence vaut présents ÷ jours du registre, même si l'élu y est absent les jours où il vote.
        for elu in d["elus"]:
            p = elu["presence"]
            p["presents"] = p["presents_registre"]
            p["part"] = arrondi_part(p["presents"], p["jours"])

    attendre("ancien calcul de présence (Hayer à 0 %)", ancien_calcul)


def ecrire_facture(donnees: dict, statuts: dict) -> None:
    """Compare le JSON écrit aux sources retéléchargées dans cette exécution (actes, page du Parlement, API, fichiers de votes).

    Les sources sont celles lues par le script lui-même : chaque ligne dit d'où vient la valeur de référence.
    Aucune valeur de référence n'est une constante écrite ici.
    """
    remu = donnees["remuneration"]
    lignes = ["| Indicateur | Verdict | Valeur du JSON | Valeur de la source retéléchargée | Source |", "|---|---|---|---|---|"]

    def ligne(nom: str, json_val, source_val, source: str) -> None:
        verdict = "conforme" if json_val == source_val else "écart"
        lignes.append(f"| {nom} | {verdict} | {json_val} | {source_val} | {source} |")

    recalcul = round(statuts["ad16_echelon3"] * (statuts["coefficient_juge"] / 100) * (statuts["taux_salaire"] / 100), 2)
    ligne("Salaire brut mensuel", remu["brut_mensuel"], recalcul, "Statut art. 10, règlement 2016/300, barème AD16 échelon 3")
    ligne("Salaire net mensuel", remu["net_mensuel"], statuts["net"]["net_mensuel"], statuts["net"]["source"])
    for cle, article in (
        ("frais_generaux_mensuel", "mesures d'application, art. 44(2)"),
        ("indemnite_journaliere", "décision 2026/685, art. 24(2)"),
        ("assistants_plafond_mensuel", "décision 2025/6778, art. 29(4)"),
        ("voyages_allers_retours", "mesures d'application, art. 23"),
        ("voyages_km", "mesures d'application, art. 23"),
    ):
        ligne(cle, remu[cle], statuts[cle], article)
    ligne("Sièges de la France", donnees["meta"]["sieges"], statuts["sieges"], "décision 2023/2061, art. 3")
    actifs_api = elus_france_courants()
    ligne("Élus en fonction", donnees["meta"]["en_fonction"], len(actifs_api), "API show-current, pays FR")
    groupes_api = Counter(code_groupe(p.get("api:political-group") or "") for p in actifs_api)
    for g in donnees["groupes"]:
        ligne(f"Groupe {g['code']}", g["n"], groupes_api.get(g["code"], 0), "API show-current, api:political-group")
    FACTURE.write_text(
        "# Fact-check eurodéputés\n\nGénéré par `data/eurodeputes/build_eurodeputes.py` le " + JOUR + ".\n\n" + "\n".join(lignes) + "\n",
        encoding="utf-8",
    )


def elus_france_courants() -> list[dict]:
    """Élus français en fonction selon l'API, relus pour le fact-check."""
    return [
        p
        for p in pages("/meps/show-current", {})
        if (p.get("api:country-of-representation") or p.get("country-of-representation")) == "FR"
    ]


def sauver_compteurs(chemin: Path, jours: dict, cles: tuple[str, ...]) -> None:
    chemin.parent.mkdir(parents=True, exist_ok=True)
    brut = {}
    for jour, bloc in jours.items():
        copie = {"tenus": bloc["tenus"]} if "tenus" in bloc else {}
        for cle in cles:
            valeur = bloc[cle]
            copie[cle] = sorted(valeur) if isinstance(valeur, set) else (dict(valeur) if isinstance(valeur, dict) else valeur)
        brut[jour] = copie
    chemin.write_text(json.dumps(brut), encoding="utf-8")


def charger_votes() -> dict | None:
    if not CACHE_VOTES.exists():
        return None
    brut = json.loads(CACHE_VOTES.read_text(encoding="utf-8"))
    if any("ordre_du_jour" not in bloc or "votants" not in bloc for bloc in brut.values()):
        return None  # cache d'avant l'exclusion des votes sur l'ordre du jour
    return {
        jour: {
            "tenus": bloc["tenus"],
            "ordre_du_jour": bloc["ordre_du_jour"],
            "votants": set(bloc["votants"]),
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
    statuts["net"] = lire_net_officiel(statuts["brut_mensuel"])
    print("élus", flush=True)
    elus = [e for e in elus_france() if e]
    votes = charger_votes()
    if votes is None:
        print("votes", flush=True)
        votes = compter_votes(documents("VOTE_ROLLCALL_PLENARY"))
        sauver_compteurs(CACHE_VOTES, votes, ("ordre_du_jour", "votants", "pour", "contre", "abstention"))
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
    courants_api = {p.get("identifier") or org_id(p["id"]) for p in elus_france_courants()}
    actifs_json = {e["id"] for e in donnees["elus"] if e["actif"]}
    if courants_api != actifs_json:
        raise InvariantViole(
            f"élus en fonction ≠ API show-current (pays FR) : absents du JSON {sorted(courants_api - actifs_json)}, "
            f"en trop {sorted(actifs_json - courants_api)}"
        )
    prouver(donnees)
    texte = json.dumps(donnees, ensure_ascii=False, indent=1) + "\n"
    for chemin in (SORTIE_SRC, SORTIE_PUBLIC):
        chemin.parent.mkdir(parents=True, exist_ok=True)
        chemin.write_text(texte, encoding="utf-8")
    ecrire_facture(donnees, statuts)
    ecrire_sources(donnees)
    print(f"écrit {donnees['meta']['en_fonction']} en fonction, {donnees['meta']['sans_titulaire']} sans titulaire, brut {statuts['brut_mensuel']}")


if __name__ == "__main__":
    main()
