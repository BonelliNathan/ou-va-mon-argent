#!/usr/bin/env python3
"""Calcule les 5 cas tests du simulateur complet à partir de baremes-2026.json.
Reproduit la logique IR de app/src/lib/impot.ts (non modifié)."""
import json, os
B = json.load(open(os.path.join(os.path.dirname(__file__), '..', 'baremes-2026.json')))
P = B['pass']['annuel']
S = B['salarie_prive_cotisations_salariales']
C = B['csg_crds_activite']
E = B['salarie_prive_cotisations_patronales']
R = B['rgdu_2026']
IR = dict(limites=[11600, 29579, 84577, 181917], taux=[0, .11, .30, .41, .45], demi=1807,
          decote_seuil={'seul': 1982, 'couple': 3277}, decote_forfait={'seul': 897, 'couple': 1483},
          decote_taux=.4525, ab_min=509, ab_max=14555, seuil=61)

def salarie(brut):
    t1 = min(brut, P); t2 = max(0, min(brut, 8*P) - P)
    cot = S['vieillesse_deplafonnee']*brut + (S['vieillesse_plafonnee']+S['agirc_arrco_t1_salarie']+S['ceg_t1_salarie'])*t1 \
        + (S['agirc_arrco_t2_salarie']+S['ceg_t2_salarie'])*t2
    if brut > P: cot += S['cet_salarie_si_brut_sup_pass']*min(brut, 8*P)
    ass = C['assiette'] if isinstance(C['assiette'], (int, float)) else 0.9825
    base = ass*min(brut, 4*P) + max(0, brut - 4*P)
    csg_ded = C['csg_deductible']*base; csg_non = C['csg_non_deductible']*base; crds = C['crds']*base
    return dict(cot=cot, csg=csg_ded+csg_non+crds, net=brut-cot-csg_ded-csg_non-crds,
                imposable=brut-cot-csg_ded)

def employeur(brut, moins_50=True, ge_11=True):
    t1 = min(brut, P); t2 = max(0, min(brut, 8*P) - P)
    fnal = E['fnal_moins_50'] if moins_50 else E['fnal_50_et_plus']
    tdelta = R['tdelta_fnal_0_10'] if moins_50 else R['tdelta_fnal_0_50']
    imput = {  # cotisations sur lesquelles la RGDU s'impute
        'maladie': E['maladie_taux_applicable_cas_general']*brut,
        'vieillesse': E['vieillesse_deplafonnee']*brut + E['vieillesse_plafonnee']*t1,
        'fnal': fnal*t1, 'famille': E['allocations_familiales_taux_applicable_cas_general']*brut,
        'csa': E['csa']*brut,
        'retraite_compl': E['agirc_arrco_t1_employeur']*t1 + E['agirc_arrco_t2_employeur']*t2
            + E['ceg_employeur']['t1']*t1 + E['ceg_employeur']['t2']*t2
            + (E['cet_employeur']*min(brut, 8*P) if brut > P else 0),
        'chomage': E['chomage_patronal']*min(brut, 4*P),
    }
    atmp = E['at_mp_moyen_national']*brut
    atmp_imputable = min(atmp, R['plafond_imputation_atmp']*brut)
    hors = {  # hors champ RGDU
        'atmp_non_imputable': atmp - atmp_imputable, 'ags': E['ags']*min(brut, 4*P),
        'dialogue_social': E['dialogue_social']*brut,
        'formation_ta': (E['formation_taxe_apprentissage_11_et_plus'] if ge_11 else E['formation_taxe_apprentissage_moins_11'])*brut,
    }
    smic = R['smic_annuel_reference']
    if brut < 3*smic:
        coef = R['tmin'] + tdelta*(0.5*(3*smic/brut - 1))**R['p']
        coef = min(round(coef, 4), R['tmin'] + tdelta)
    else:
        coef = 0
    rgdu = min(coef*brut, sum(imput.values()) + atmp_imputable)
    brut_pat = sum(imput.values()) + atmp + sum(hors.values())
    return dict(brut_patronal=brut_pat, rgdu=rgdu, net_patronal=brut_pat-rgdu, coef=coef)

def impot_bareme(rev, parts):
    q = max(0, rev)/parts; imp = 0; bas = 0
    for i, t in enumerate(IR['taux']):
        haut = IR['limites'][i] if i < len(IR['limites']) else float('inf')
        if q > bas: imp += (min(q, haut)-bas)*t
        bas = haut
    return imp*parts

def parts(sit, enfants):
    n = max(0, enfants)
    return (2 if sit == 'couple' else 1) + min(n, 2)*0.5 + max(0, n-2)

def calcul_ir(rni, sit, enfants):
    p = parts(sit, enfants); base = 2 if sit == 'couple' else 1
    imp = impot_bareme(rni, p)
    dp = round((p-base)*2)
    if dp > 0:
        second = impot_bareme(rni, base) - dp*IR['demi']
        if second > imp: imp = second
    imp = round(imp)
    if imp < IR['decote_seuil'][sit]:
        imp = max(0, imp - max(0, IR['decote_forfait'][sit] - IR['decote_taux']*imp))
    imp = round(imp)
    return 0 if imp < IR['seuil'] else imp

def abattement(x):
    return 0 if x <= 0 else min(x, min(IR['ab_max'], max(IR['ab_min'], 0.1*x)))

def tva(ttc, taux):
    return ttc*taux/(1+taux)

def r(x): return round(x)

# ---------- Passe 2 : TVA sur toute la consommation + accises énergie ----------
ST = json.load(open(os.path.join(os.path.dirname(__file__), 'tva_structure_sortie.json')))
EP = B['taux_epargne_par_quintile_2022']
EN = B['accises_energie_logement_2026']

def uc(adultes, enfants):
    return 1 + 0.5*(adultes-1) + 0.3*enfants

def taux_epargne(rd_par_uc):
    pts = [(EP['revenu_disponible_net_par_uc_eur'][k], EP['quintiles_niveau_de_vie'][k]) for k in ['C1','C2','C3','C4','C5']]
    if rd_par_uc <= pts[0][0]: return pts[0][1]
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        if rd_par_uc <= x1:
            return y0 + (y1-y0)*(rd_par_uc-x0)/(x1-x0)
    return pts[-1][1]

def conso_taxes(rd, n_uc, logement, courses=None, carburant=None, gazole_prix=None):
    """Estime la consommation totale = revenu disponible × (1 − taux d'épargne), répartie selon la
    structure Insee 2025 ; remplace alimentation/carburant par les montants déclarés si fournis.
    logement : 'locataire' (loyers payés) ou 'proprietaire' (loyers imputés, fictifs)."""
    e = taux_epargne(rd/n_uc)
    C = rd*(1-e)
    P_ = ST['postes']
    loy = P_['logement_loyers']
    loyers_payes = next(x['montant_m'] for x in loy['detail'] if x['code'] == 'CP041')/1000
    loyers_imputes = next(x['montant_m'] for x in loy['detail'] if x['code'] == 'CP042')/1000
    montants = {g: p['montant_md'] for g, p in P_.items()}
    montants['logement_loyers'] = loyers_payes if logement == 'locataire' else loyers_imputes
    montants.pop('non_taxable', None)
    tot = sum(montants.values())
    parts = {g: m/tot for g, m in montants.items()}
    dep = {g: C*s for g, s in parts.items()}
    fixes = {}
    if courses is not None: fixes['alimentation'] = courses
    if carburant is not None: fixes['carburants'] = carburant
    reste_part = 1 - sum(parts[g] for g in fixes)
    reste = C - sum(fixes.values())
    for g in dep:
        if g in fixes: dep[g] = fixes[g]
        else: dep[g] = reste*parts[g]/reste_part
    tva_par_poste = {g: dep[g]*P_[g]['taux_effectif_tva_sur_ttc'] for g in dep}
    # accises énergie du logement (part de la facture TTC)
    ener = dep['energie_logement']
    # sous-postes CP045 (Insee, comptes nationaux 2025, M€) : électricité 39 014 ; gaz 18 121 ; autres combustibles 8 869
    elec, gaz, autres = 39014.2, 18121.2, 66004.1-39014.2-18121.2
    pe = EN['prix_moyen_ttc_eur_mwh']
    acc_elec = elec/pe['electricite']*EN['electricite_menages_eur_mwh']['2026-08-01_2027-01-31']
    acc_gaz = gaz/pe['gaz']*EN['gaz_naturel_combustible_eur_mwh']['2026-08-01_2027-01-31']
    part_accise_energie = (acc_elec+acc_gaz)/(elec+gaz+autres)
    accise_energie = ener*part_accise_energie
    # accise carburant
    prix = gazole_prix or B['prix_carburants']['gazole_moyenne_2025_eur_litre']
    accise_carb = dep['carburants']/prix*B['accises_energie_2026']['gazole_eur_litre']
    tva_totale = sum(tva_par_poste.values())
    imputes = dep['logement_loyers'] if logement == 'proprietaire' else 0
    return dict(taux_epargne=round(e, 3), consommation_estimee=r(C),
                consommation_payee_hors_loyers_imputes=r(C-imputes),
                tva_totale=r(tva_totale),
                tva_detail={g: r(v) for g, v in tva_par_poste.items() if v >= 1},
                accise_energie_logement=r(accise_energie), accise_carburant=r(accise_carb),
                tva_et_accises=r(tva_totale+accise_energie+accise_carb))

def main():
    out = {}
    men = B['nombre_menages_2025']['valeur']
    conso = B['consommation_menages_2025']
    alim_moy = conso['par_fonction_md']['alimentation_boissons_non_alcoolisees']*1e9/men
    carb_moy = conso['carburants_lubrifiants_md']*1e9/men
    TF = B['taxe_fonciere_2025']['montant_moyen_par_particulier_eur']
    tva_alim = B['tva']['taux']['reduit']
    tva_taux_eff = B['tva']['part_effective_panier']['tva_simulee_sur_consommation_ttc_2016']

    # Cas 1 : SMIC, seul, locataire ; courses 350 €/mois ; voiture, carburant = moyenne
    b = B['smic']['annuel_brut_en_vigueur_dec_2026']
    s = salarie(b); e = employeur(b)
    ir = calcul_ir(s['imposable']-abattement(s['imposable']), 'seul', 0)
    courses = 350*12
    tva_courses = tva(courses, tva_alim)
    # carburant : moyenne par ménage, gazole, prix TTC supposé 1,70 €/l (hypothèse, à confirmer)
    prix_gazole = B['prix_carburants']['gazole_moyenne_2025_eur_litre']
    litres = carb_moy/prix_gazole
    taxes_carb = litres*B['accises_energie_2026']['gazole_eur_litre'] + tva(carb_moy, 0.20)
    A = s['cot'] + s['csg'] + ir
    out['1_smic_seul_locataire'] = dict(brut=b, net=r(s['net']), cot_sal=r(s['cot']), csg_crds=r(s['csg']), ir=ir,
        tva_courses=r(tva_courses), taxes_carburant=r(taxes_carb), total_paye_par_toi=r(A+tva_courses+taxes_carb),
        employeur_net=r(e['net_patronal']), rgdu=r(e['rgdu']), coef_rgdu=e['coef'])

    # Cas 2 : 3 000 € brut/mois cadre propriétaire ; courses 500 €/mois ; TF 1 117
    b = 36000; s = salarie(b); e = employeur(b)
    ir = calcul_ir(s['imposable']-abattement(s['imposable']), 'seul', 0)
    tva_courses = tva(500*12, tva_alim)
    A = s['cot'] + s['csg'] + ir
    out['2_3000_cadre_proprietaire'] = dict(brut=b, net=r(s['net']), cot_sal=r(s['cot']), csg_crds=r(s['csg']), ir=ir,
        taxe_fonciere=TF, tva_courses=r(tva_courses), total_paye_par_toi=r(A+TF+tva_courses),
        employeur_net=r(e['net_patronal']), coef_rgdu=e['coef'])

    # Cas 3 : couple 2 enfants, chacun 2 190 € net/mois (médiane privé 2024) ; courses 700 €/mois
    def brut_pour_net(net):
        lo, hi = 0, net*2
        for _ in range(60):
            m = (lo+hi)/2
            if salarie(m)['net'] < net: lo = m
            else: hi = m
        return hi
    b = brut_pour_net(2190*12)
    s = salarie(b); e = employeur(b)
    rni = 2*(s['imposable']-abattement(s['imposable']))
    ir = calcul_ir(rni, 'couple', 2)
    tva_courses = tva(700*12, tva_alim)
    A = 2*(s['cot']+s['csg']) + ir
    out['3_couple_2_enfants'] = dict(brut_chacun=r(b), net_chacun=r(s['net']), cot_sal_foyer=r(2*s['cot']),
        csg_crds_foyer=r(2*s['csg']), ir=ir, tva_courses=r(tva_courses), total_paye_par_toi=r(A+tva_courses),
        employeur_net_foyer=r(2*e['net_patronal']))

    # Cas 4 : auto-entrepreneur BNC 40 k€, sans versement libératoire
    ca = 40000; M = B['micro_entrepreneur_2026']
    cot = ca*M['cotisations']['bnc_non_reglemente']
    benefice = ca*(1-0.34)  # abattement micro-BNC 34 % (CGI 102 ter), à confirmer
    ir = calcul_ir(benefice, 'seul', 0)
    out['4_autoentrepreneur_bnc_40k'] = dict(ca=ca, cotisations_sociales=r(cot), abattement_micro_bnc='34 %',
        benefice_imposable=r(benefice), ir=ir, versement_liberatoire_option=r(ca*M['versement_liberatoire_ir']['bnc']),
        total_paye_par_toi=r(cot+ir))

    # Cas 5 : investisseur, salaire 50 000 € brut, PEA gains retirés après 5 ans 5 000 €, loyers nus 10 000 € (micro-foncier)
    b = 50000; s = salarie(b); e = employeur(b)
    fonc = 10000*(1-B['revenus_fonciers']['micro_foncier_abattement'])
    ir_sans = calcul_ir(s['imposable']-abattement(s['imposable']), 'seul', 0)
    ir_avec = calcul_ir(s['imposable']-abattement(s['imposable'])+fonc, 'seul', 0)
    ir_fonc = ir_avec - ir_sans
    ps_fonc = fonc*B['revenus_fonciers']['prelevements_sociaux_location_nue']
    pea = 5000*B['revenus_du_capital_2026']['pfu_general']['prelevements_sociaux']
    out['5_investisseur_pea_locatif'] = dict(brut=b, net=r(s['net']), cot_sal=r(s['cot']), csg_crds=r(s['csg']),
        ir_salaire=ir_sans, revenu_foncier_imposable=r(fonc), ir_sur_foncier=ir_fonc, ps_foncier=r(ps_fonc),
        pea_ps=r(pea), total_paye_par_toi=r(s['cot']+s['csg']+ir_avec+ps_fonc+pea), employeur_net=r(e['net_patronal']))

    # ---------- Passe 2 : TVA sur toute la consommation et accises énergie ----------
    p2 = {}
    c1 = out['1_smic_seul_locataire']
    rd = c1['net'] - c1['ir']
    p2['1_smic_seul_locataire'] = conso_taxes(rd, uc(1, 0), 'locataire', courses=350*12, carburant=carb_moy)
    c2 = out['2_3000_cadre_proprietaire']
    rd = c2['net'] - c2['ir']
    p2['2_3000_cadre_proprietaire'] = conso_taxes(rd, uc(1, 0), 'proprietaire', courses=500*12)
    c3 = out['3_couple_2_enfants']
    rd = 2*c3['net_chacun'] - c3['ir']
    p2['3_couple_2_enfants'] = conso_taxes(rd, uc(2, 2), 'locataire', courses=700*12)  # logement non précisé : locataire (hypothèse)
    c4 = out['4_autoentrepreneur_bnc_40k']
    rd = c4['ca'] - c4['cotisations_sociales'] - c4['ir']  # avant charges professionnelles : surestimé
    p2['4_autoentrepreneur_bnc_40k'] = conso_taxes(rd, uc(1, 0), 'locataire')
    c5 = out['5_investisseur_pea_locatif']
    rd = c5['net'] + 10000 - (c5['ir_salaire'] + c5['ir_sur_foncier']) - c5['ps_foncier']  # logement non précisé : propriétaire
    p2['5_investisseur_pea_locatif'] = conso_taxes(rd, uc(1, 0), 'proprietaire')
    for k, v in p2.items():
        base = out[k]['total_paye_par_toi']
        # total passe 1 incluait TVA courses et taxes carburant : on les retire pour éviter le double compte
        anciens = out[k].get('tva_courses', 0) + out[k].get('taxes_carburant', 0)
        v['total_passe1_hors_conso'] = base - anciens
        v['total_paye_par_toi_passe2'] = base - anciens + v['tva_et_accises']
    print(json.dumps(dict(moyennes=dict(alimentation_par_menage=r(alim_moy), carburant_par_menage=r(carb_moy)), cas=out, passe2=p2),
                     ensure_ascii=False, indent=1))

if __name__ == '__main__':
    main()
