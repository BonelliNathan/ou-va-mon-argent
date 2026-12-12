#!/usr/bin/env python3
"""Prélèvements obligatoires (PO) : vue macro « Tous les prélèvements obligatoires » (app/src/data/prelevements.json).

Sources primaires (fichiers bruts officiels enregistrés dans data/prelevements/raw/, Insee, comptes nationaux annuels, base 2020) :
- t_3216_fr.xlsx : tableau 3.216 « Prélèvements obligatoires par sous-secteurs des administrations publiques et pour l'Union européenne »
  (répartition par bénéficiaire, en Md€ et en % du PIB). https://www.insee.fr/fr/statistiques/fichier/8988845/t_3216_fr.xlsx
- t_3217_fr.xlsx : tableau 3.217 « Principaux impôts par catégorie » (grands postes, crédits d'impôt, total des PO).
  https://www.insee.fr/fr/statistiques/fichier/8988845/t_3217_fr.xlsx
Page de publication : https://www.insee.fr/fr/statistiques/8988845
Contrôle croisé : FIPECO, fiche « La définition, le niveau et la répartition des prélèvements obligatoires »
  https://www.fipeco.fr/fiche/La-d%C3%A9finition%2C-le-niveau-et-la-r%C3%A9partition-des-pr%C3%A9l%C3%A8vements-obligatoires

Aucun chiffre n'est saisi à la main : tout est lu dans les deux classeurs. Chaque ligne est retrouvée par son libellé officiel
(pas par son numéro), pour qu'un décalage de lignes dans une future publication arrête le script au lieu de lire une autre ligne.

Statut : les classeurs 3.216 et 3.217 portent la date interne du 10 mai 2026 (compte provisoire 2025). La page Insee du 28 août 2026
indique que seuls les tableaux 3.201 et 3.212 à 3.215 ont été actualisés avec le compte semi-définitif avancé.

Lancer : python3 data/prelevements/build_prelevements.py
"""
from __future__ import annotations

import hashlib
import json
import pathlib
import sys

import openpyxl

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1]))
from lib import invariants  # noqa: E402

R = pathlib.Path(__file__).resolve().parents[2]
RAW = R / 'data/prelevements/raw'
DEST = R / 'app/src/data/prelevements.json'

URL_PAGE = 'https://www.insee.fr/fr/statistiques/8988845'
URL_3216 = 'https://www.insee.fr/fr/statistiques/fichier/8988845/t_3216_fr.xlsx'
URL_3217 = 'https://www.insee.fr/fr/statistiques/fichier/8988845/t_3217_fr.xlsx'
URL_FIPECO = 'https://www.fipeco.fr/fiche/La-d%C3%A9finition%2C-le-niveau-et-la-r%C3%A9partition-des-pr%C3%A9l%C3%A8vements-obligatoires'

# Tolérances : les classeurs donnent le millième de Md€ ; 5 bénéficiaires arrondis au millième => 0,003 Md€ au plus.
TOLERANCE_SOMME_MD = 0.003
TOLERANCE_PART_PCT = 0.01  # parts stockées à 2 décimales
ANNEE_MIN_ATTENDUE = 2025


def sha256(chemin: pathlib.Path) -> str:
    return hashlib.sha256(chemin.read_bytes()).hexdigest()


class Tableau:
    """Un onglet Insee : années en ligne 3, libellés en colonne B, valeurs aux croisements."""

    def __init__(self, chemin: pathlib.Path, onglet: str):
        self.nom = chemin.name
        self.ws = openpyxl.load_workbook(chemin, data_only=True)[onglet]
        self.colonnes = {
            c.value: c.column for c in self.ws[3] if isinstance(c.value, int) and 1900 < c.value < 2100
        }
        self.modifie = openpyxl.load_workbook(chemin).properties.modified.date().isoformat()

    def ligne(self, prefixe: str, depuis: int = 1, jusqua: int | None = None, exact: bool = False) -> int:
        """Numéro de l'unique ligne dont le libellé (colonne B, espaces réduits) commence par le préfixe donné."""
        cible = ' '.join(prefixe.split())
        trouvees = [
            r for r in range(depuis, (jusqua or self.ws.max_row) + 1)
            if (' '.join(str(self.ws.cell(r, 2).value or '').split()) == cible if exact
               else ' '.join(str(self.ws.cell(r, 2).value or '').split()).startswith(cible))
        ]
        if len(trouvees) != 1:
            raise invariants.InvariantViole(f'{self.nom} : libellé {prefixe!r} trouvé {len(trouvees)} fois (attendu 1)')
        return trouvees[0]

    def valeur(self, ligne: int, annee: int) -> float:
        v = self.ws.cell(ligne, self.colonnes[annee]).value
        if not isinstance(v, (int, float)):
            libelle = self.ws.cell(ligne, 2).value
            raise invariants.InvariantViole(f'{self.nom} : pas de valeur numérique pour {libelle!r} en {annee} ({v!r})')
        return float(v)

    @property
    def derniere_annee(self) -> int:
        return max(self.colonnes)


def part(montant: float, total: float) -> float:
    return round(100.0 * montant / total, 2)


def ligne_montant(code: str, nom: str, montant: float, total: float, **extra) -> dict:
    return {'code': code, 'nom': nom, 'md': round(montant, 3), 'part_pct': part(montant, total), **extra}


def construire() -> dict:
    t216 = Tableau(RAW / 't_3216_fr.xlsx', 'T_3216')
    t217 = Tableau(RAW / 't_3217_fr.xlsx', 'T_3217')

    annee = t216.derniere_annee
    invariants.toutes_vraies(
        [annee == t217.derniere_annee, annee >= ANNEE_MIN_ATTENDUE],
        'prélèvements : même dernière année dans 3.216 et 3.217',
        f'3.216 : {t216.derniere_annee}, 3.217 : {t217.derniere_annee}',
    )

    # --- Totaux, lus dans les deux tableaux, doivent coïncider ---
    l_pib_216 = t216.ligne('En % du produit intérieur brut')
    l_total_216 = t216.ligne('S13 et S212 - Prélèvements obligatoires', jusqua=l_pib_216)
    total = t216.valeur(l_total_216, annee)
    pct_pib = t216.valeur(t216.ligne('S13 et S212 - Prélèvements obligatoires', depuis=l_pib_216), annee)
    l_total_217 = t217.ligne('Prélèvements obligatoires = (I)+(II)+(III)+(IV)')
    total_217 = t217.valeur(l_total_217, annee)
    pct_pib_217 = t217.valeur(l_total_217 + 1, annee)
    invariants.toutes_vraies(
        [abs(total - total_217) <= TOLERANCE_SOMME_MD, abs(pct_pib - pct_pib_217) <= 0.001,
         'PIB' in str(t217.ws.cell(l_total_217 + 1, 2).value)],
        'prélèvements : total et % du PIB identiques dans 3.216 et 3.217',
        f'{total} / {total_217} ; {pct_pib} / {pct_pib_217}',
    )

    # --- Bénéficiaires (3.216), bloc « En milliards d'euros » puis bloc « En % du produit intérieur brut » ---
    beneficiaires_src = [
        ('S1314', 'Sécurité sociale', 'S1314 - Administrations de sécurité sociale', 'Administrations de sécurité sociale'),
        ('S13111', 'État', 'S13111 - État', 'État'),
        ('S1313', 'Collectivités locales', 'S1313 - Administrations publiques locales', 'Administrations publiques locales'),
        ('S13112', "Organismes de l'État (ODAC)", "S13112 - Organismes divers d'administration centrale", "Organismes divers d'administration centrale"),
        ('S212', 'Union européenne', "S212 - Institutions et organes de l'Union européenne", "Institutions et organes de l'Union européenne"),
    ]
    beneficiaires = []
    for code, nom, prefixe, nom_insee in beneficiaires_src:
        md = t216.valeur(t216.ligne(prefixe, jusqua=l_pib_216), annee)
        pib = t216.valeur(t216.ligne(prefixe, depuis=l_pib_216), annee)
        beneficiaires.append(ligne_montant(code, nom, md, total, nom_insee=nom_insee, pct_pib=round(pib, 3)))

    # Détail de la Sécurité sociale (impôts / cotisations), après transferts de recettes fiscales.
    secu = t216.ligne('S1314 - Administrations de sécurité sociale', jusqua=l_pib_216)
    detail_secu = {
        'impots_md': round(t216.valeur(secu + 1, annee), 3),
        'cotisations_sociales_md': round(t216.valeur(secu + 2, annee), 3),
    }
    centrale_md = t216.valeur(t216.ligne('S1311 - Administration publique centrale', jusqua=l_pib_216), annee)

    # --- Grands postes (3.217) ---
    l = {k: t217.ligne(p, exact=(k == 'cotisations_imputees')) for k, p in {
        'tva': 'Taxe sur la valeur ajoutée (TVA) (D211)',
        'csg': 'Contribution sociale généralisée (CSG)',
        'ir': "Impôt sur le revenu des personnes physiques (IRPP), avant crédits d'impôt",
        'ir_ci_deduit': "Crédits d'impôt sur l'IRPP : utilisés",
        'ir_ci_paye': "Crédits d'impôt sur l'IRPP : au-delà",
        'is': "Impôt sur les sociétés (IS), avant crédits d'impôt",
        'is_ci_deduit': "Crédits d'impôt sur l'IS : utilisés",
        'is_ci_paye': "Crédits d'impôt sur l'IS : au-delà",
        'cotisations': 'Cotisations sociales effectives',
        'cotisations_imputees': 'Cotisations sociales imputées',
        'ensemble': 'Ensemble des impôts et cotisations sociales (I)',
        'non_collectes': 'Impôts et cotisations sociales susceptibles de ne pas être collectés (II)',
        'credits': "Crédits d'impôt (IV)",
    }.items()}
    v = {k: t217.valeur(r, annee) for k, r in l.items()}

    postes_src = [
        ('cotisations_sociales', 'Cotisations sociales', v['cotisations'], 'Cotisations sociales effectives (hors cotisations imputées)'),
        ('tva', 'TVA', v['tva'], 'Taxe sur la valeur ajoutée (D211)'),
        ('csg', 'CSG', v['csg'], 'Contribution sociale généralisée, hors CSG prélevée sur les jeux'),
        ('ir', 'Impôt sur le revenu', v['ir'], "Impôt sur le revenu des personnes physiques, avant crédits d'impôt"),
        ('is', 'Impôt sur les sociétés', v['is'], "Impôt sur les sociétés, avant crédits d'impôt"),
    ]
    postes = [ligne_montant(code, nom, md, total, definition=d) for code, nom, md, d in postes_src]
    autres_md = total - sum(p['md'] for p in postes)
    autres_impots_bruts = v['ensemble'] - v['cotisations'] - v['cotisations_imputees'] - v['tva'] - v['csg'] - v['ir'] - v['is']
    ajustements = v['non_collectes'] + v['credits']
    postes.append(ligne_montant(
        'autres', 'Autres prélèvements', autres_md, total,
        definition='Solde calculé : total des prélèvements obligatoires moins les cinq postes ci-dessus',
        decomposition={
            'autres_impots_bruts_md': round(autres_impots_bruts, 3),
            'impots_et_cotisations_non_collectes_md': round(v['non_collectes'], 3),
            'credits_impot_md': round(v['credits'], 3),
        },
    ))

    # --- Invariants ---
    invariants.cles_uniques(beneficiaires, 'code', 'prélèvements : un bénéficiaire par code')
    invariants.cles_uniques(postes, 'code', 'prélèvements : un poste par code')
    invariants.somme_egale_total([b['md'] for b in beneficiaires], round(total, 3), TOLERANCE_SOMME_MD,
                                 'prélèvements : somme des bénéficiaires = total')
    invariants.somme_egale_total([p['md'] for p in postes], round(total, 3), TOLERANCE_SOMME_MD,
                                 'prélèvements : somme des grands postes (dont Autres) = total')
    invariants.somme_egale_total([autres_impots_bruts, ajustements], autres_md, TOLERANCE_SOMME_MD,
                                 "prélèvements : Autres = autres impôts bruts + non collectés + crédits d'impôt")
    invariants.somme_egale_total([detail_secu['impots_md'], detail_secu['cotisations_sociales_md']],
                                 next(b['md'] for b in beneficiaires if b['code'] == 'S1314'), TOLERANCE_SOMME_MD,
                                 'prélèvements : Sécurité sociale = impôts + cotisations')
    etat_odac = sum(b['md'] for b in beneficiaires if b['code'] in ('S13111', 'S13112'))
    invariants.somme_egale_total([etat_odac], centrale_md, TOLERANCE_SOMME_MD,
                                 'prélèvements : État + ODAC = administration publique centrale')
    for lignes, nom in ((beneficiaires, 'bénéficiaires'), (postes, 'postes')):
        invariants.part_egale_partie_sur_total(
            [dict(x, total=round(total, 3)) for x in lignes],
            part='part_pct', partie='md', total='total', tolerance=TOLERANCE_PART_PCT,
            nom=f'prélèvements : part = montant ÷ total ({nom})', identifiant='code',
        )
    # Fourchettes crédibles, et cohérence montant / PIB : le PIB implicite doit être plausible.
    pib_md = total / (pct_pib / 100)
    invariants.toutes_vraies(
        [1000 < total < 2500, 35 < pct_pib < 55, 2500 < pib_md < 4000]
        + [b['md'] > 0 for b in beneficiaires] + [p['md'] > 0 for p in postes],
        'prélèvements : fourchettes crédibles (total, % PIB, PIB implicite, montants positifs)',
        f'total {total}, % PIB {pct_pib}, PIB implicite {pib_md:.1f}',
    )
    # Chaque année de 3.217 : les grandes catégories d'impôts + cotisations = ensemble (I), et (I)+(II)+(III)+(IV) = PO.
    # Sans ce contrôle, une erreur sur un poste serait absorbée par le solde « Autres ».
    categories = ['Taxe sur la valeur ajoutée (TVA) (D211)', 'Impôts et droits sur les importations (D212)',
                  'Impôts sur les produits (D214)', "Impôts sur les salaires et la main d'œuvre (D291)",
                  'Impôts divers sur la production (D292)', 'Impôts courants sur le revenu (D51)',
                  'Autres impôts courants (D59)', 'Impôts en capital (D91r)', 'Cotisations sociales']
    l_ensemble = t217.ligne('Ensemble des impôts et cotisations sociales (I)')
    l_cotis = t217.ligne('Cotisations sociales', jusqua=l_ensemble, exact=True)
    for a in sorted(t217.colonnes):
        montants = []
        for c in categories:
            ligne_c = l_cotis if c == 'Cotisations sociales' else t217.ligne(c, exact=True)
            x = t217.ws.cell(ligne_c, t217.colonnes[a]).value
            montants.append(float(x) if isinstance(x, (int, float)) else 0.0)  # catégorie absente une année = 0
        invariants.somme_egale_total(montants, t217.valeur(l_ensemble, a), TOLERANCE_SOMME_MD,
                                     f'prélèvements : catégories = ensemble des impôts et cotisations en {a}')
        passage = [t217.valeur(l_ensemble + k, a) for k in range(4)]
        invariants.somme_egale_total(passage, t217.valeur(l_ensemble + 6, a), TOLERANCE_SOMME_MD,
                                     f'prélèvements : (I)+(II)+(III)+(IV) = PO en {a}')
    # La CSG est une composante des impôts courants sur le revenu ; l'IR et l'IS aussi : chacun reste sous ce total.
    d51 = t217.valeur(t217.ligne('Impôts courants sur le revenu (D51)'), annee)
    invariants.toutes_vraies([v['csg'] + v['ir'] + v['is'] < d51],
                             'prélèvements : CSG + IR + IS < impôts courants sur le revenu', f'{d51}')

    # Sous-totaux de 3.217 : cotisations effectives + imputées = cotisations sociales ;
    # crédits d'impôt (IV) = crédits sur l'IRPP + crédits sur l'IS. Une erreur sur les cotisations effectives est ainsi bloquée.
    l_cotis_total = t217.ligne('Cotisations sociales', exact=True)
    credits_ir_is = [l['ir_ci_deduit'], l['ir_ci_paye'], l['is_ci_deduit'], l['is_ci_paye']]
    for a in sorted(t217.colonnes):
        lire = lambda rr: float(x) if isinstance(x := t217.ws.cell(rr, t217.colonnes[a]).value, (int, float)) else 0.0
        invariants.somme_egale_total([lire(l['cotisations']), lire(l['cotisations_imputees'])], lire(l_cotis_total),
                                     TOLERANCE_SOMME_MD, f'prélèvements : cotisations effectives + imputées = cotisations en {a}')
        # Identité vraie de 2020 à 2025 seulement : en 2018-2019, la source a d'autres crédits d'impôt (écart de 0,57 Md€).
        if a >= 2020 and isinstance(t217.ws.cell(l['credits'], t217.colonnes[a]).value, (int, float)):
            invariants.somme_egale_total([lire(rr) for rr in credits_ir_is], lire(l['credits']), TOLERANCE_SOMME_MD,
                                         f"prélèvements : crédits d'impôt = crédits IRPP + crédits IS en {a}")

    # Chaque année disponible : la somme des bénéficiaires égale le total (la méthode peut changer au fil du temps).
    annees_non_detaillees = []
    for a in sorted(t216.colonnes):
        tot_a = t216.valeur(l_total_216, a)
        valeurs_a = [t216.ws.cell(t216.ligne(p, jusqua=l_pib_216), t216.colonnes[a]).value for _, _, p, _ in beneficiaires_src]
        if not isinstance(tot_a, (int, float)) or not all(isinstance(x, (int, float)) for x in valeurs_a):
            annees_non_detaillees.append(a)  # « N.D. » : découpage par bénéficiaire non disponible cette année-là
            continue
        somme_a = sum(float(x) for x in valeurs_a)
        invariants.somme_egale_total([somme_a], tot_a, TOLERANCE_SOMME_MD, f'prélèvements : bénéficiaires = total en {a}')

    statut = 'provisoire'
    source_commune = 'Insee, comptes nationaux annuels, base 2020, « Dépenses et recettes des administrations publiques en 2025 »'
    return {
        'meta': {
            'note': 'Généré par data/prelevements/build_prelevements.py. Aucun chiffre saisi à la main.',
            'unite_montants': "milliards d'euros",
            'unite_de_comptage': invariants.unite_de_comptage('lignes', 'prélèvements : unité de comptage'),
        },
        'annee': annee,
        'statut': statut,
        'statut_detail': (
            f'Compte provisoire 2025 : classeurs Insee 3.216 et 3.217 datés du {t216.modifie} ; la page Insee du 28/08/2026 '
            "ne signale d'actualisation (compte semi-définitif avancé) que pour les tableaux 3.201 et 3.212 à 3.215."
        ),
        'total_md': round(total, 3),
        'total_md_arrondi': round(total, 1),
        'pct_pib': round(pct_pib, 3),
        'pct_pib_arrondi': round(pct_pib, 1),
        'pib_implicite_md': round(pib_md, 1),
        'source': source_commune + ', tableaux 3.216 et 3.217',
        'source_url': URL_PAGE,
        'par_beneficiaire': {
            'annee': annee,
            'statut': statut,
            'source': source_commune + ', tableau 3.216',
            'source_url': URL_3216,
            'fichier': 'data/prelevements/raw/t_3216_fr.xlsx',
            'sha256': sha256(RAW / 't_3216_fr.xlsx'),
            'lignes': beneficiaires,
            'detail_securite_sociale': detail_secu,
            'administration_centrale_etat_et_odac_md': round(centrale_md, 3),
        },
        'par_poste': {
            'annee': annee,
            'statut': statut,
            'source': source_commune + ', tableau 3.217',
            'source_url': URL_3217,
            'fichier': 'data/prelevements/raw/t_3217_fr.xlsx',
            'sha256': sha256(RAW / 't_3217_fr.xlsx'),
            'lignes': postes,
            'impot_sur_le_revenu_net_credits_md': round(v['ir'] + v['ir_ci_deduit'] + v['ir_ci_paye'], 3),
            'impot_sur_les_societes_net_credits_md': round(v['is'] + v['is_ci_deduit'] + v['is_ci_paye'], 3),
            'passage_au_total': {
                'ensemble_impots_et_cotisations_md': round(v['ensemble'], 3),
                'non_collectes_md': round(v['non_collectes'], 3),
                'cotisations_imputees_md': round(-v['cotisations_imputees'], 3),
                'credits_impot_md': round(v['credits'], 3),
            },
        },
        'controle_croise': {
            'source': 'FIPECO, « La définition, le niveau et la répartition des prélèvements obligatoires »',
            'source_url': URL_FIPECO,
            'fichier': 'data/prelevements/raw/fipeco-po.html',
            'resultat': 'FIPECO reprend l\'Insee : 1 305 Md€ et 43,6 % du PIB en 2025 ; par bénéficiaire 56,2 % Sécurité sociale, 27,4 % État, 14,6 % collectivités locales, 1,6 % ODAC, 0,2 % Union européenne ; cotisations sociales 34,2 % et TVA 16,0 % du total.',
            'sha256': sha256(RAW / 'fipeco-po.html'),
        },
        'notes_perimetre': [
            "Les prélèvements obligatoires sont les impôts et cotisations sociales effectives reçus par les administrations publiques et les institutions de l'Union européenne, nets des crédits d'impôt et des montants non recouvrables ; les cotisations sociales imputées en sont exclues.",
            'Les bénéficiaires sont comptés après transferts de recettes fiscales entre administrations.',
            "L'impôt sur le revenu et l'impôt sur les sociétés sont comptés avant crédits d'impôt ; les crédits d'impôt sont déduits du total, donc dans la ligne « Autres prélèvements ».",
            "La ligne « Autres prélèvements » est un solde calculé : autres impôts (taxe foncière, accises, droits de succession, CFE, etc.) moins les crédits d'impôt et les montants non recouvrables.",
            "Définition Eurostat différente : FIPECO indique 46,0 % du PIB en 2025 selon Eurostat, contre 43,6 % selon l'Insee.",
        ],
    }


if __name__ == '__main__':
    out = construire()
    DEST.write_text(json.dumps(out, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    print('écrit', DEST.relative_to(R))
    print(f"{out['annee']} ({out['statut']}) : total {out['total_md']} Md€, {out['pct_pib']} % du PIB")
    for bloc in ('par_beneficiaire', 'par_poste'):
        for x in out[bloc]['lignes']:
            print(f"  {bloc:16} {x['nom']:32} {x['md']:9.3f} Md€ {x['part_pct']:6.2f} %")

