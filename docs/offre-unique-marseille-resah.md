# Marseille (70,3 %) et Réseau des acheteurs hospitaliers / Resah (72,4 %) : pourquoi autant d'offres uniques ?

*DECP 2025, offres connues (2 163 marchés Marseille, 2 266 Resah). Calculs : `data/marches/decp_pourquoi_unique_2025.json` + analyses du 3 déc. 2026. Rien ici n'est une accusation : ce sont des hypothèses, chacune avec son test.*

## 1. Commune de Marseille — le profil est celui de micro-achats des mairies de secteur
**Constats (mesurés dans DECP) :**
- 1 521 marchés à offre unique ; **973 titulaires distincts**, les 5 premiers pèsent 4,9 % → **pas de concentration sur quelques fournisseurs**.
- **Montant médian 1 208 €** pour les offres uniques contre 8 346 € pour les autres ; **94,9 % sont < 40 000 €** (contre 74,0 % des autres).
- Procédure : 1 140 en procédure adaptée, 257 sans publicité ni concurrence (91 % d'offre unique dans cette procédure).
- Objets : « mairie » (de secteur) dans 435 marchés dont **86 % à offre unique** ; « spectacle » 84 % ; « animation » 76 % ; « accueil collectif de mineurs » 93 %. Exemples : *transport RTM bateau pour les jeunes… de la mairie* (247,50 €), *jeux de société pour l'accueil collectif des mineurs… de la mairie* (222 €), *entrée parc… mairie* (1 300 €).
- CPV des offres uniques : 92 (loisirs/culture/sport, 76 % d'offre unique), 75 (administration, 89 %), 22 (imprimés, 92 %), 79 (services aux entreprises).

**Ce que disent les sources publiques :**
- CRC PACA, rapport définitif (cabinets de conseil, 2019-2023, `PAR2025-0035`) : « absence de computation des seuils », « non-respect de l'exclusivité des accords-cadres et effets d'abonnement » ; 1 171 marchés de prestations intellectuelles pour 28,3 M€. https://www.ccomptes.fr/sites/default/files/2025-02/PAR2025-0035.pdf
- CRC PACA, contrôle de la commune (cahier n° 2, 16/10/2026) : coordination limitée entre les 8 mairies de secteur et les services centraux (selon Marseille Actualité). https://marseille-actualite.fr/marseille-crc-absenteisme-gestion-municipale/
- achatpublic.info : défaut de cartographie des risques de corruption relevé par la CRC.

**Hypothèses vérifiables :**
- **H-M1 (micro-achats sous seuil)** : l'essentiel est composé d'achats de quelques centaines d'euros faits par devis auprès d'un seul fournisseur, déclarés « 1 offre » → *Test* : part des marchés < 4 000 € : 73,2 % des offres uniques contre 40,3 % des autres (**déjà vérifié : l'écart existe**). *Test restant* : taux d'offre unique hors sous-seuil (> 40 000 €) pour Marseille.
- **H-M2 (fragmentation/absence d'agrégation)** : des besoins homogènes sont éclatés par secteur au lieu d'être mutualisés (cf. CRC : seuils non calculés). *Test* : regrouper par (objet normalisé, mois) et sommer ; si des familles dépassent 40 k€ cumulés, alerte.
- **H-M3 (exclusivité artistique)** : les spectacles relèvent de droits exclusifs (motif classique des marchés sans concurrence). *Test* : TED/BOAMP « motif d'attribution directe » ; CADA : justifications des 257 marchés sans concurrence.
- **Hypothèse écartée : une poignée de fournisseurs captifs** (973 titulaires, top 5 = 4,9 %).

## 2. Resah (Réseau des acheteurs hospitaliers, centrale d'achat) — un artefact de déclaration plus qu'un manque de concurrence
**Constats (mesurés) :**
- 1 641 lignes à offre unique, mais **622 objets distincts** : beaucoup de lignes répètent le même objet. Top titulaires : Compagnie Française Informatique (149 lignes), Heliaq (140), **Computacenter France (126 + 88 sur deux établissements = 214)**, Realease Capital (106), Bastide Le Confort Médical (71), Ricoh (41), GE Medical (35).
- Procédure « Appel d'offres restreint » : **96 % d'offre unique** (761 lignes), dont 230 « Bibliothèque de logiciels multi-éditeurs et prestations associées », 119 « consultation lancée par le Resah agissant d'une… » et 98 « location et prestations associées ».
- Les 126 lignes Computacenter du même objet ont **64 lieux d'exécution différents**, des montants de 20 k€ à 20 M€ (ex. `2025F13190`, 20 M€) : **une ligne par établissement membre**, pas un marché par consultation.
- Montant médian des lignes à offre unique : 500 000 € contre 3,36 M€ pour les autres.

**Preuve externe (avis d'attribution BOAMP, via Akkel) :** l'accord-cadre « Bibliothèque de logiciels multi-éditeurs… établissements de santé, ESMS, SDIS et départements » (GIP Resah, avis 24-138386, publié le 11/12/2024) mentionne **« Offres reçues : 2 »** au niveau du lot, un accord-cadre **mono-attributaire** (Computacenter), plafond 1,2 Md€, exécuté **par marchés subséquents**. Une consultation initiale en appel d'offres ouvert avait été déclarée sans suite faute d'offres régulières, puis relancée en procédure avec négociation. Et pour le lot « communes > 250 000 hab. » : 2 offres ; « autres communes » : 3 offres. https://www.akkel.fr/appel-offre/2024-138386-bibliotheque-logiciels-multi-editeurs
→ **Les lignes DECP des marchés subséquents affichent « 1 offre » alors que l'accord-cadre en a reçu 2 ou 3** : le champ `offresrecues` des marchés subséquents ne mesure pas la concurrence de la consultation initiale.

**Hypothèses vérifiables :**
- **H-R1 (artefact subséquents)** : le taux de 72 % reflète les marchés subséquents par établissement membre, pas la concurrence de la centrale. *Test* : rapprocher chaque ligne de l'accord-cadre (`idaccordcadre`, absent/« CDL » dans les lignes vues) et du nombre d'offres de l'avis d'attribution (BOAMP/TED : champ « Offres reçues » par lot). *Résultat déjà obtenu* : 2 offres au niveau cadre pour l'accord APOLLO santé.
- **H-R2 (marché de niche)** : logiciels (CPV 48 : 95 % d'offre unique), informatique (30 : 96 %), matériel médical (33 : 61 %) : l'ECA et l'étude TED de la Cour & Lykke (CBS) classent la santé et les consommables médicaux parmi les secteurs les plus exposés. Effet réel mais **ne suffit pas** à expliquer 72 %.
- **H-R3 (concentration)** : 5 titulaires = 37 % des offres uniques (253 titulaires au total) → concentration modérée, cohérente avec des accords-cadres mono-attributaires.

## 2bis. Test de l'indicateur robuste (marchés ≥ 40 000 €, hors sans-concurrence, hors « subséquent »)
Connecteur `decp_offre_unique_robuste` (`data/marches/decp_offre_unique_robuste_2025.json`) — 166 571 marchés retenus, taux national **19,7 %** :
- **Marseille : 70,3 % → 19,9 % (206 marchés)** : H-M1 **confirmée** — dès qu'on retire les micro-achats et les marchés sans concurrence, Marseille est au niveau national (19,7 %). Le chiffre de 70 % décrit une pratique de micro-achats, pas un déficit de concurrence sur les gros marchés.
- **Resah : 72,4 % → 64,2 % (1 659 marchés)** : H-R1 **seulement partiellement confirmée** : le filtre « subséquent » ne capte pas les lignes de Resah (leurs objets ne portent pas ce mot). L'écart avec les 2-3 offres de l'avis d'attribution reste à expliquer ligne à ligne (rapprochement par `idaccordcadre`).
- Paris pour comparaison : 26,9 % → 15,6 %.
- Acheteurs à 100 % même après filtre (Versailles 81/81, Petit-Bourg 62/62…) : cohérent avec une **valeur par défaut « 1 »** dans le logiciel de saisie ; *hypothèse non démontrée*.

## 2ter. Recoupement TED (avis d'attribution eForms, France 2025, `data/marches/ted_offres_fra_2025.json`)
- TED : 32 783 avis d'attribution français ; 16 822 portent un nombre d'offres (eForms) ; **offre unique 19,3 %** (ouverte 16,9 %, négociée avec publication 11,6 %, **négociée sans publication 87,6 %**). Ordre de grandeur cohérent avec le taux robuste DECP (19,7 %) et la Commission (22 % pour la France, périmètre différent).
- **GIP Resah : 32,6 % d'offre unique (46 avis TED) contre 72,4 % dans DECP** → au niveau des consultations, la concurrence est nettement plus forte que ne le laisse croire DECP : **soutient H-R1** (les lignes DECP des centrales d'achat mesurent autre chose que la consultation initiale).
- AP-HM : 60,3 % (58 avis) ; Ville de Versailles 47,9 % (48 avis) — nettement moins que les 100 % de DECP, ce qui renforce l'hypothèse d'une valeur par défaut « 1 » côté DECP pour Versailles (non démontrée).
- Motifs d'attribution directe déclarés (texte libre, 33 783 avis → ~200 motifs lisibles) : surtout « marché négocié sans publicité… R2122-3 » (code de la commande publique), « droits exclusifs » (9 avis), recours R.551-7 CJA (avis d'attribution volontaire). Le motif est donc **dans TED/BOAMP, pas dans DECP**.
- Limites : TED = seuils européens uniquement (pas les micro-achats de Marseille) ; seuls ~51 % des avis ont le nombre d'offres.

## 3. Conséquence pour le site
Ne pas présenter le taux d'offre unique d'une **centrale d'achat** (Resah, UGAP…) comme un indicateur de concurrence : il faut le calculer **au niveau de la consultation** (avis d'attribution) et non des marchés subséquents. Pour les communes, le taux est surtout un indicateur de **micro-achats**. Un indicateur plus robuste : taux d'offre unique sur les marchés **≥ 40 000 € hors marchés subséquents et hors SPMC**.

## 4. Ce qui reste à faire
1. ~~Calculer ce taux robuste pour tous les acheteurs~~ : fait (1 981 acheteurs ≥ 20 marchés) ; reste à exclure explicitement les centrales d'achat.
2. Rapprocher DECP ↔ TED sur les avis eForms (nombre d'offres par lot) : voir `data/marches/ted_offres_fra_2025.json`.
3. CADA : justificatifs des 257 marchés sans mise en concurrence de Marseille 2025.
