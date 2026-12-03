# Feuille de route restante — dépenses publiques FR

*Mise à jour : 3 déc. 2026, fin de session (~10:50 Bogotá). Pas de chiffres inventés. Remplace la version « clôture 2h ».*

## État global du projet en 10 lignes
1. **Site/app** (React/Vite, Simple et Détaillé) : aides internationales (APD par pays, UE, multilatéral, FEP, Ukraine via l'UE, séries Maghreb/Afrique), **offre unique par acheteur** (indicateur brut et robuste) et **prix unitaires (mobilier)** ; `app/dist` reconstruit, aucun serveur lancé.
2. **Données** : 140 sources cataloguées (`sources.json`, `SOURCES.md`), 866 Mo de données locales, chaque chiffre avec fiabilité (vérifié/partiel/non vérifié).
3. **Connecteurs** : 31 tests en direct (`python3 -m connectors check`) → 29 OK, 2 KO connus et non contournés (`ugap` TLS, `oecp` 403 anti-bot) ; `--since` partout.
4. **Limites d'API** : limiteur par hôte configurable (`limits.json`), exports ODS, Parquet SIRENE, TED par fenêtres, Wayback ; tableau par source dans `docs/api-limites-et-exploitation.md`.
5. **Offre unique** : 24,6 % (DECP 2025, offres connues) ; **robuste 18,8 %** ; TED 19,3 % ; BOAMP sous les seuils 16,8 % (33 % des avis avec nombre d'offres).
6. **Marseille 70 % → 19,9 %** (micro-achats) ; **Resah 72 % → 32,7 %** hors marchés subséquents (TED : 32,6 %).
7. **Prix unitaires** : pas d'API ; pilote encadré = 2 acheteurs (Vélizy 2021-2024, Saint-Carreuc 2026) + 1 panier ; comparatif **non comparable** assumé (voir `docs/prix-unitaires-pilote.md`).
8. **Digues** : `docs/challenge-voix-haute.md` (append-only, boucles 3 à 5) ; ~140 commits atomiques, **aucun push**.
9. **Tests** : limiteur (4) + prix unitaires (6) ; vérifications croisées dans les docs.
10. **Règles tenues** : aucun compte, tunnel ni dépense ; aucune protection contournée (Cloudflare economie.gouv.fr, TLS UGAP/Mégalis, CGU Pappers : arrêt).

## Actions pour Nathan (humaines)
- **CADA ciblées** : modèle prêt dans `docs/cada-chorus-et-prix-unitaires.md` (rien envoyé). Cibles : un marché Marseille à offre unique ; un subséquent Resah/UniHA d'un CHU ; motif du choix à Saint-Carreuc (offre moins chère non retenue).
- **Clé INSEE gratuite** (inscription portail-api.insee.fr) : facultative.
- **Décider** si on veut un scraping plus large de délibérations (veille d'avenants) : rendement mesuré ≈ 2 acheteurs sur 13 examinés.
- **Push** : seulement après validation (`LISEZMOI-push.md`).

## Prochaines étapes techniques (ordre de valeur)
1. Resah : rapprocher chaque subséquent de son accord-cadre (7/128 retrouvés dans DECP) ; compléter la liste des centrales d'achat (hors SIRENE par nom).
2. BOAMP : étendre à 2022-2024 (`--since`) et croiser avec DECP par numéro d'avis pour le motif d'attribution directe.
3. Prix unitaires : veille de délibérations d'avenants (mots-clés « BPU révisé », « prix unitaires HT ») ; réessayer le portail Mégalis si le TLS de la box change (sinon lecture manuelle).
4. Appli : filtres par région et par CPV pour l'offre unique ; export CSV du comparatif.
5. Jointure séjour×tarif MCO (GHS × volumes ScanSanté) avec méthode documentée ; dumps Damir mensuels.
6. Parser art.37 CSV MEN/Intérieur ; synchroniser `tools/index.template.*` avec les onglets récents ; simulateur à retirer ou finir.

## Trous ouverts (priorisés)
1. Prix unitaires hors médicaments et mobilier : **CADA** (doctrine : BPU non communicable en principe, mais pièces annexées à une délibération publique oui).
2. UGAP catalogue/tarifs : TLS EOF → archive officielle ou abandon documenté.
3. OECP 2023 : PDF non archivé.
4. Masse hospitalière dérivée (GHS×activité).
5. DECP départemental fin ; salaires individuels hors art.37.

## À ouvrir en premier
`SOURCES.md` · `docs/challenge-voix-haute.md` · `docs/api-limites-et-exploitation.md` · `docs/offre-unique-marseille-resah.md` · `docs/prix-unitaires-pilote.md` · `docs/cada-chorus-et-prix-unitaires.md`
