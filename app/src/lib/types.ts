export type Fiabilite = 'vérifié' | 'partiel' | 'non vérifié' | 'vérifié (absence)' | string;

export type Pays = {
  code: string;
  nom: string;
  region: string;
  net_2024: number | null;
  brut_2024?: number | null;
  dons_2024?: number | null;
  multi_2024?: number | null;
  huma_2024?: number | null;
  net?: Record<string, number | null>;
  humanitaire?: Record<string, number | null>;
  multilateral_impute?: Record<string, number | null>;
};

export type AideApp = {
  meta: { titre?: string; source?: string; unite_pays?: string; precautions?: string | string[] };
  annee_focus: string;
  agregats: { code: string; nom: string; net_2024: number | null; brut_2024?: number | null; multi_2024?: number | null }[];
  packs: {
    maghreb: {
      titre: string;
      net_bilateral: number;
      multilateral_impute: number;
      humanitaire: number;
      pays: { code: string; nom: string; net_2024: number | null; multi_2024: number | null; huma_2024: number | null }[];
      source: string;
      fiabilite: Fiabilite;
    };
    afrique: {
      titre: string;
      lignes: { code: string; nom: string; net_2024: number | null; brut_2024?: number | null; multi_2024?: number | null }[];
      source: string;
      fiabilite: Fiabilite;
    };
  };
  pays: Pays[];
  /** Décomposition 2024 (OCDE DAC1 et DAC2A), générée par tools/export_aide_canaux.py ; millions de dollars courants. */
  canaux_2024?: {
    annee: string; total: number; bilateral: number; multilateral: number; ue_institutions: number;
    bilateral_dons: number; bilateral_prets_bruts: number; bilateral_remboursements: number; bilateral_recouvrements_dons: number;
    en_france_etudiants: number; en_france_refugies_et_autres: number; en_france_administration: number;
    source: string; source_url: string;
  };
  multilaterales?: { code: string; nom: string; net: Record<string, number | null>; net_2024: number | null }[];
  ue?: {
    budget_ue_2024: {
      psr_ue_execute_md_eur: number; ressources_propres_totales_md_eur: number; depenses_ue_en_france_md_eur: number;
      solde_net_comptable_md_eur: number; solde_net_methode_commission_md_eur: number; ngeu_recus_md_eur: number;
      detail_ressources_md_eur: Record<string, number>; fiabilite: Fiabilite; source: string; pourquoi_partiel: string;
    };
    serie_psr_ue_jaune_plf_2027?: { psr_ue_execute: Record<string, number>; psr_ue_lfi: Record<string, number>; solde_net_2025: { comptable_md_eur: number; commission_hors_ngeu_md_eur: number }; source: string };
    apd_via_ue_musd: { commission_europeenne: Record<string, number>; fonds_europeen_developpement: Record<string, number>; note: string; fiabilite: Fiabilite };
  };
  ukraine_via_ue?: {
    avertissement: string; lecture: string; manques: string[];
    flux: { id: string; libelle: string; nature: string; statut: string; source: string; montant_france_md_eur?: number; montant_france_meur?: Record<string, number>; citation?: string }[];
  };
  series_maghreb_afrique?: {
    meta: { annees: number[]; limites: string[]; unite: string };
    maghreb: { total: Record<string, (number | null)[]>; pays: Record<string, { nom: string; net: (number | null)[] }> };
    afrique: { agregats_ocde: Record<string, { net: (number | null)[] }> };
    synthese: Record<string, number>;
  };
  fep?: {
    contribution_meae_programme_105: { '2025_meur': number; '2026_plf_meur': number; perimetre: string; amendement_2027: string };
    plafond_fep_md_eur: { initial: number; actuel: number; source: string };
    nature: string;
    sources: { nom: string; url: string; citation: string }[];
    manques: string[];
  };
  guerre: {
    ukraine: {
      titre: string;
      apd_dac2a: { net: Record<string, number | null>; multilateral_impute: Record<string, number | null>; note: string; fiabilite: Fiabilite };
      hors_apd_estimations: {
        libelle: string;
        valeur_basse: number | null;
        valeur_haute: number | null;
        unite: string;
        annee: string;
        organisme: string;
        ce_qui_est_compte: string;
        ce_qui_ne_l_est_pas: string;
        source: string;
        url: string;
        fiabilite: Fiabilite;
      }[];
      cascade_ue: { note: string; kiel_part_ue_attribuee_md_eur: number; kiel_bilateral_plus_part_ue_md_eur: number; fiabilite: Fiabilite; source: string };
      manques: string[];
    };
    israel_palestine: {
      titre: string;
      israel: { statut: string; preuve: string; ne_pas_conclure: string; fiabilite: Fiabilite; apd_dac2a: null };
      territoires_palestiniens: {
        code: string;
        nom: string;
        note: string;
        net: Record<string, number | null>;
        humanitaire: Record<string, number | null>;
        fiabilite: Fiabilite;
      };
    };
  };
};

export type Mode = 'simple' | 'detaille';

export type Drill =
  | { kind: 'root' }
  | { kind: 'region'; region: string }
  | { kind: 'pack'; pack: 'maghreb' | 'afrique' | 'ukraine' | 'palestine' | 'ue' | 'multi' }
  | { kind: 'pays'; code: string };

export type Sujet = 'argent' | 'aide' | 'marches' | 'prix';

export type Acheteur = {
  id: string; nom: string | null; n: number; connus: number; unique: number; taux: number; montant_eur: number;
  part_spmc: number | null; taux_robuste?: number | null; centrale?: string | null; n_robuste?: number | null; taux_hors_spmc: number | null; procedure: string | null; cpv: string[];
};

export type Marches = {
  meta: { annee: number; source: string; fiabilite: string; note: string; avertissement: string };
  reference: { taux_robuste_national_pct?: number | null; definition_robuste?: string; taux_national_pct: number; taux_national_hors_spmc_pct: number; part_spmc_pct: number };
  par_procedure: { procedure: string; total: number; taux_offre_unique_pct: number | null }[];
  par_systeme_source: { source: string; total: number; offres_manquantes_pct: number; taux_offre_unique_pct: number | null }[];
  acheteurs: Acheteur[];
};

export interface PrixLigne {
  acheteur: string; categorie: 'chaise' | 'table' | 'bureau'; description: string; annee: number; prix_ht: number; prix_ttc: number;
  ttc_origine: string; type_prix: string; titulaire: string; retenu: boolean; source_url: string; source_note: string; limites: string[];
}
export interface PrixUnitaires {
  meta: { avertissement: string; pas_comparable: string[]; tva_hypothese_pct: number };
  groupes: Record<string, { lignes: number; acheteurs: string[]; par_annee: Record<string, { n: number; acheteurs: number; min_ht: number; max_ht: number }> }>;
  lignes: PrixLigne[];
  paniers: { acheteur: string; panier: string; offres_total_ht: Record<string, number>; retenu: string; note: string; source_url: string }[];
  sans_prix_unitaire_lus: { acheteur: string; acte: string; constat: string }[];
}
