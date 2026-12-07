# Prochaines tâches (au 6 décembre 2026)

## 1. Page Députés : données plus discriminantes + tri
La page `/deputes/` (données : `data/deputes/build_deputes.py` → `deputes.json`) varie peu d'un député à l'autre. Chercher et intégrer, **par député, avec source** :
- cumul de mandats et fonctions (maire, adjoint, conseiller départemental/régional, président d'intercommunalité…) et cumul de rémunérations, avec le plafond légal d'écrêtement (1,5 × l'indemnité parlementaire de base) ;
- fonctions à l'Assemblée qui majorent l'indemnité (président, questeurs, vice-présidents, présidents de commission, rapporteurs généraux…) et montant de la majoration ;
- déclarations HATVP : activités annexes rémunérées, participations, activités des collaborateurs/proches (open data HATVP) ;
- ancienneté (nombre de mandats), âge, profession d'origine, emploi de collaborateurs familiaux si publié ;
- par député : taux de participation (scrutins votés / scrutins tenus pendant son mandat) et coût par vote auquel il a participé, avec à côté sa présence en commission et une ligne factuelle : « Ce chiffre ne compte que les votes en séance ; le travail en commission et en circonscription n'y figure pas. »
- toute autre info publique sourcée qui différencie vraiment les députés.
Puis : une section « Situations particulières » et un outil de tri/filtre (cumul, fonction majorée, activités annexes, participation…). Endpoint API correspondant. Sources à documenter dans `SOURCES.md`.

## 2. Bloc « À qui on doit la dette »
Répartition des détenteurs de la dette de l'État (non-résidents, assureurs, banques, Banque de France…). Source visée : Banque de France Webstat, série DET2 (l'API demande une clé gratuite ; tenter l'export CSV manuel), ou Agence France Trésor. Aucun chiffre sans source.
