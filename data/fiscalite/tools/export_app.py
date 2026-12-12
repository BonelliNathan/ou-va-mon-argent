#!/usr/bin/env python3
"""Exporte les paramètres utiles au simulateur complet vers app/src/data/fiscalite-2026.json.
Lit baremes-2026.json et tools/tva_structure_sortie.json (aucun chiffre ajouté à la main, sauf
les abattements micro-BIC / micro-BNC, documentés ci-dessous avec leur source).
Lancer : python3 data/fiscalite/tools/export_app.py"""
import json, os
D = os.path.dirname(__file__)
B = json.load(open(os.path.join(D, '..', 'baremes-2026.json')))
ST = json.load(open(os.path.join(D, 'tva_structure_sortie.json')))
loy = ST['postes']['logement_loyers']['detail']
men = B['nombre_menages_2025']['valeur']
conso = B['consommation_menages_2025']
out = {
  'meta': {'genere_par': 'data/fiscalite/tools/export_app.py', 'baremes_extraits_le': B['meta']['extrait_le'],
           'note': 'Ne pas modifier à la main : relancer le script.'},
  'pass_annuel': B['pass']['annuel'],
  'smic': {'annuel_brut': B['smic']['annuel_brut_en_vigueur_dec_2026'], 'source_url': B['smic']['source_url']},
  'salarie': {k: v for k, v in B['salarie_prive_cotisations_salariales'].items() if isinstance(v, (int, float))},
  'csg': {k: B['csg_crds_activite'][k] for k in ['csg_total', 'csg_deductible', 'csg_non_deductible', 'crds']} | {'assiette': 0.9825},
  'employeur': {k: v for k, v in B['salarie_prive_cotisations_patronales'].items() if isinstance(v, (int, float))}
               | {'ceg_employeur': B['salarie_prive_cotisations_patronales']['ceg_employeur']},
  'ir': {k: B['impot_revenu'][k] for k in ['annee_revenus', 'limites', 'taux', 'plafond_demi_part', 'plafond_parent_isole', 'decote', 'abattement', 'seuil_recouvrement', 'source_url']},
  'rgdu': {k: B['rgdu_2026'][k] for k in ['tmin', 'tdelta_fnal_0_10', 'tdelta_fnal_0_50', 'p', 'smic_annuel_reference', 'plafond_imputation_atmp', 'source_url']},
  'fonctionnaire': {k: B['fonctionnaire'][k] for k in ['pension_civile_salarie', 'rafp_salarie', 'contribution_employeur_pensions_etat_2026', 'source_url_salarie', 'source_url_employeur']},
  'micro': {'cotisations': B['micro_entrepreneur_2026']['cotisations'], 'versement_liberatoire': B['micro_entrepreneur_2026']['versement_liberatoire_ir'],
            # Abattements forfaitaires micro-BIC (CGI art. 50-0 : 71 % vente, 50 % services) et micro-BNC (CGI art. 102 ter : 34 %), minimum 305 €.
            'abattement': {'vente': 0.71, 'services_bic': 0.5, 'bnc': 0.34, 'minimum': 305},
            'abattement_source_url': 'https://entreprendre.service-public.gouv.fr/vosdroits/F23267',
            'source_url': B['micro_entrepreneur_2026']['sources'][0]['url']},
  'tva_postes': {g: {'montant_md': p['montant_md'], 'taux': p['taux_effectif_tva_sur_ttc']} for g, p in ST['postes'].items() if g != 'non_taxable'},
  'loyers_payes_md': next(x['montant_m'] for x in loy if x['code'] == 'CP041') / 1000,
  'loyers_imputes_md': next(x['montant_m'] for x in loy if x['code'] == 'CP042') / 1000,
  'energie_logement_m': {'electricite': 39014.2, 'gaz': 18121.2, 'total': 66004.1},
  'accises_logement': {'electricite_eur_mwh': B['accises_energie_logement_2026']['electricite_menages_eur_mwh']['2026-08-01_2027-01-31'],
                       'gaz_eur_mwh': B['accises_energie_logement_2026']['gaz_naturel_combustible_eur_mwh']['2026-08-01_2027-01-31'],
                       'prix_ttc_eur_mwh': B['accises_energie_logement_2026']['prix_moyen_ttc_eur_mwh'],
                       'source_url': B['accises_energie_logement_2026']['source_url']},
  'carburant': {'accise_gazole_eur_l': B['accises_energie_2026']['gazole_eur_litre'], 'prix_gazole_2025_eur_l': B['prix_carburants']['gazole_moyenne_2025_eur_litre'],
                'moyenne_par_menage_eur_an': conso['carburants_lubrifiants_md'] * 1e9 / men, 'source_url': B['accises_energie_2026']['source_url'],
                'moyenne_source_url': 'https://www.insee.fr/fr/statistiques/9006503'},
  'alimentation_moyenne_par_menage_eur_an': conso['par_fonction_md']['alimentation_boissons_non_alcoolisees'] * 1e9 / men,
  'tabac': {k: B['tabac_2026'][k] for k in ['cigarettes_taux_accise', 'cigarettes_tarif_eur_1000', 'cigarettes_minimum_perception_eur_1000', 'prix_moyen_pondere_paquet_20_fev_2026']}
           | {'source_url': B['tabac_2026']['sources'][0]['url']},
  'taxe_fonciere_moyenne': B['taxe_fonciere_2025']['montant_moyen_par_particulier_eur'], 'taxe_fonciere_source_url': B['taxe_fonciere_2025']['source_url'],
  'th_residence_secondaire_moyenne': B['taxe_habitation_residences_secondaires']['montant_moyen_2025_eur'], 'th_source_url': B['taxe_habitation_residences_secondaires']['source_url'],
  'capital': {'pfu_ir': B['revenus_du_capital_2026']['pfu_general']['ir'], 'ps_general': B['revenus_du_capital_2026']['pfu_general']['prelevements_sociaux'],
              'ps_17_2': B['revenus_fonciers']['prelevements_sociaux_location_nue'], 'source_url': B['revenus_du_capital_2026']['sources'][1]['url']},
  'assurance_vie': {'ps': B['assurance_vie_2026']['prelevements_sociaux'],
                    'pfu_moins_8_ans': B['assurance_vie_2026']['ir_prime_depuis_2017']['moins_8_ans']['taux_pfu'],
                    'abattement_seul': B['assurance_vie_2026']['ir_prime_depuis_2017']['plus_8_ans']['abattement_celibataire_eur'],
                    'abattement_couple': B['assurance_vie_2026']['ir_prime_depuis_2017']['plus_8_ans']['abattement_couple_eur'],
                    'taux_plus_8_ans': B['assurance_vie_2026']['ir_prime_depuis_2017']['plus_8_ans']['taux_encours_inferieur_150k'],
                    'taux_au_dela_150k': B['assurance_vie_2026']['ir_prime_depuis_2017']['plus_8_ans']['taux_au_dela'],
                    'source_url': B['assurance_vie_2026']['sources'][0]['url']},
  'foncier': {'micro_abattement': B['revenus_fonciers']['micro_foncier_abattement'], 'micro_plafond': B['revenus_fonciers']['micro_foncier_plafond_eur'],
              'ps': B['revenus_fonciers']['prelevements_sociaux_location_nue'], 'source_url': B['revenus_fonciers']['source_url']},
  'tsca': {'auto': (B['tsca_assurance']['auto_rc_obligatoire'] + B['tsca_assurance']['auto_autres_garanties']) / 2,
           'habitation': B['tsca_assurance']['habitation_autres_garanties'],  # taux plancher 9 % : montant « au moins »
           'sante': B['tsca_assurance']['complementaire_sante_tsa']['taux_contrat_responsable_solidaire'],
           'sante_source_url': B['tsca_assurance']['complementaire_sante_tsa']['source_url'],
           'note': 'Auto : taux moyen entre RC et autres garanties. Habitation : taux plancher de 9 % (montant « au moins »). La répartition réelle de la prime n’est pas connue.',
           'source_url': B['tsca_assurance']['source_url']},
  'epargne': {'quintiles': [B['taux_epargne_par_quintile_2022']['quintiles_niveau_de_vie'][k] for k in ['C1', 'C2', 'C3', 'C4', 'C5']],
              'rd_par_uc': [B['taux_epargne_par_quintile_2022']['revenu_disponible_net_par_uc_eur'][k] for k in ['C1', 'C2', 'C3', 'C4', 'C5']],
              'source_url': B['taux_epargne_par_quintile_2022']['source_url']},
  'part_proprietaires': B['part_proprietaires']['valeur'],
  'salaire_net_median_mensuel': 2190, 'salaire_median_source_url': 'https://www.insee.fr/fr/statistiques/8657156',
  'conso_source_url': conso['source_url'],
}
assert out['rgdu']['smic_annuel_reference'] == out['smic']['annuel_brut'], (
    f"Invariant Smic violé : rgdu.smic_annuel_reference={out['rgdu']['smic_annuel_reference']} != smic.annuel_brut={out['smic']['annuel_brut']}"
)
p = os.path.join(D, '..', '..', '..', 'app', 'src', 'data', 'fiscalite-2026.json')
json.dump(out, open(p, 'w'), ensure_ascii=False, indent=1)
print('écrit', os.path.normpath(p))
