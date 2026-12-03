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
  agregats: { code: string; nom: string; net_2024: number | null; multi_2024?: number | null }[];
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
      lignes: { code: string; nom: string; net_2024: number | null; multi_2024?: number | null }[];
      source: string;
      fiabilite: Fiabilite;
    };
  };
  pays: Pays[];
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
  | { kind: 'pack'; pack: 'maghreb' | 'afrique' | 'ukraine' | 'palestine' }
  | { kind: 'pays'; code: string };
