# Publier ce dépôt sur GitHub (privé)

Le catalogue est prêt en local. Le dépôt GitHub `BonelliNathan/depenses-etat` n'a pas pu être créé depuis cette session :

- Les outils Cursor GitHub connectés (`cursor-github`) permettent de lire le compte BonelliNathan, mais n'exposent ni `create_repository` ni `push_files`.
- Cursor Origin pourrait créer un dépôt dans l'espace `nathan-bonelli`, mais ce serait un dépôt Cursor, pas un dépôt GitHub, et la création exige une confirmation explicite. Aucun dépôt Origin n'a donc été créé.
- Le jeton `gh` de la boîte est ensuite à tester avec les commandes ci-dessous. S'il est en lecture seule, l'erreur de GitHub le dira.

Depuis le dossier du projet, avec un compte qui a le droit de créer un dépôt privé :

```bash
cd /workspace/depenses-etat
gh repo create BonelliNathan/depenses-etat --private --source . --remote origin --push
```

Vérifier que le dépôt est bien privé :

```bash
gh repo view BonelliNathan/depenses-etat --json isPrivate,url
```

Ne pas utiliser `--public`. Ne pas pousser vers un dépôt BPI ou Theodo.
