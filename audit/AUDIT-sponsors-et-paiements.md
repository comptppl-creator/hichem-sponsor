# Audit « Sponsors et paiements » (15/12/2026)

Artifact audité : *Sponsors et paiements*, version `1797376288-c486`, environ 1 300 lignes de HTML et JS.
Rien n'a été modifié ni publié. Aucun appel réel à Meta ou TikTok n'a été fait : toutes les données viennent de simulations.

## 1. Méthode

| Agent | Domaine | Façon de tester |
|---|---|---|
| 1 | Temps et alertes | Harnais Node avec horloge simulée et 8 fuseaux. |
| 2 | Paiements et dette | Harnais Node, plus 100 000 cas aléatoires sur les arrondis. |
| 3 | Chargement Meta/TikTok | Faux connecteur avec pagination, erreurs, curseurs et pannes. |
| 4 | Sécurité et confidentialité | jsdom et noms hostiles (XSS, injection de prompt), lecture de la déclaration et des règles de la base. |
| 5 | Bout en bout | Page réelle dans Chromium avec un faux `window.claude`. 80 scénarios, 72 captures, en 390, 360 et 320 px, thèmes clair et sombre. |
| Opus 5.5 | Contre-vérification | Relecture du code et ré-exécution des failles majeures. Aucune faille majeure n'a été infirmée. |

Les tests sont dans `audit/tests/` et se relancent avec `node <fichier>.js`.
Le test navigateur se trouve dans `audit/tests/e2e/`. Il reproduit le blocage en tA.js. Il copie l'artifact, `artifact.html`, et simule les connecteurs avec `mock.js`.

Statuts :
- **CONFIRMÉ** : reproduit en exécutant le code.
- **CODE** : démontré par lecture du code, sans reproduction.
- **À VÉRIFIER** : non testable ici, il faut un iPhone ou les vraies API.

Les cas réels que vous avez signalés :
- **« ecom 1 : 886,85 $ dû sur 900 $ (98 %), reste 13,15 $ »** : le calcul est correct.
- **« Actualisation… 7/9 comptes »** : cela ressemble à la faille C2. Un appel Meta ou TikTok qui ne répond jamais laisse l'écran figé et le bouton désactivé. Le test navigateur l'a reproduit, mais je n'ai pas prouvé que c'est la cause sur votre téléphone.

---

## 2. Failles consolidées

Les doublons ont été fusionnés : quand plusieurs agents ont trouvé la même faille, la colonne « Trouvé par » les liste tous.

### Critiques et hautes : fausses alertes, alertes ratées, application bloquée

| # | Faille | Statut | Trouvé par | Impact concret |
|---|---|---|---|---|
| **C1** | Un ad set Meta neuf à 0 $ est invisible. Le filtre `keep()` retire tout ad set sans dépense, et `fresh=[]` n'est jamais rempli. L'alerte **« Nouveau, ne consomme pas » ne peut donc jamais sonner sur Meta**. Un sponsor de plus de 14 jours sans dépense sur 7 jours disparaît lui aussi. | CONFIRMÉ (×3) | Temps, Données, Navigateur | Un client payé dont la pub ne diffuse jamais n'est pas signalé. La page affiche « Aucune alerte ». |
| **C2** | L'actualisation peut rester bloquée à jamais. Il n'y a ni délai maximum dans `call()`, ni `try/finally` dans `loadAll`. | CONFIRMÉ (capture s04b) | Données, Navigateur | L'écran reste sur « Actualisation… 8/9 » et le bouton reste désactivé jusqu'au rechargement de la page. |
| **C3** | Une seule date illisible fait planter tout l'affichage. `parts()` lève une erreur dans `model()`, et `render()` n'a pas de `try/catch`. Exemples : `start_time` invalide, ou `ttDate('0000-00-00 …')`. Le chargement reste ensuite bloqué. | CONFIRMÉ (capture s52) | Temps, Données, Sécurité, Navigateur | Page vide, aucune donnée. |
| **C4** | Un échec sur une seule requête efface tout le compte : les bonnes données sont remplacées par `{ok:false}`, puis la copie du téléphone est écrasée. Les limites de débit renvoyées dans la réponse ne sont jamais réessayées. | CONFIRMÉ | Données | Un incident réseau suffit à faire disparaître ecom 1 de toutes les vues. |
| **C5** | Si la lecture des comptes TikTok échoue, `state.tt=[]` alors que les données TikTok restent en mémoire. Les comptes TikTok sont alors traités comme des comptes Meta : requêtes Meta sur des identifiants TikTok, budgets comparés à l'historique Meta. | CONFIRMÉ | Données | Fausses alertes de budget, erreurs parasites, totaux incohérents. |
| **C6** | Les fuseaux horaires sont faux quand le jour du compte diffère de celui d'Alger (`offsetHours`). | CONFIRMÉ (rejoué) | Temps, Paiements, Données | Compte à **Dubaï** : faux « Arrêt de la dépense » de 21h à minuit. Compte à **Los Angeles** : de vrais arrêts ne sont pas signalés de 0h à 8h. La journée de la dette est aussi décalée. L'impact est nul si tous vos comptes sont réglés sur Alger ou Paris. |
| **C7** | Arrêts de dépense ratés dans plusieurs cas : sponsor démarré aujourd'hui qui cale, sponsor d'hier ayant dépensé moins de 70 %, budget au niveau campagne (CBO, Smart+), détail horaire absent ou illisible (NaN). | CONFIRMÉ | Temps, Données | Des sponsors en panne restent invisibles. Les CBO ne sont jamais surveillés. |
| **C8** | Une alerte marquée « C'est réglé » reste masquée **à vie** : le champ `at` est écrit mais jamais lu. | CONFIRMÉ | Sécurité | Un compte désactivé une 2ᵉ fois, ou une pub refusée une 2ᵉ fois, ne sonne plus. |
| **C9** | Dette d'un compte Meta qui n'est pas « ACTIVE » : la dépense est ignorée. Cela touche un compte suspendu, un compte en période de grâce, ou un compte dont la liste n'a pas encore été lue. | CONFIRMÉ | Paiements | La dette est sous-estimée justement sur les comptes bloqués pour impayé. Exemple : 100 $ affichés au lieu de 150 $. |
| **C10** | Quand la dette n'est pas calculée (lecture en échec ou en cours), aucune alerte de seuil ne s'affiche, sans aucun signal. Si les paiements n'ont pas pu être lus, les dettes sont calculées sans eux, donc gonflées. | CONFIRMÉ | Paiements | Un seuil dépassé peut passer inaperçu. À l'inverse, on peut voir de fausses alertes « Seuil atteint ». |

### Moyennes

| # | Faille | Statut | Trouvé par |
|---|---|---|---|
| **M1** | Données périmées. « Actualiser » ne force pas la relecture de la dépense de la dette, qui peut dater de 10 min. Le cache n'expire jamais, il n'y a pas de rafraîchissement automatique, et les refus sont mis en cache 1 h. Après des heures sans recharger, de fausses alertes se fabriquent (« Rien depuis 10h00 » affiché à 15h). | CONFIRMÉ | Paiements, Temps, Navigateur |
| **M2** | Arrondis : 29/100 s'affiche **28 %**. Une dette égale au seuil reste « Proche (99 %), reste 0,00 $ ». On voit aussi « -0,00 $ » et « Reste dû 0,00 $ ». | CONFIRMÉ | Paiements, Navigateur |
| **M3** | Saisies non contrôlées :<br>• un paiement négatif est accepté et **augmente** la dette ;<br>• une date dans le futur est comptée dès maintenant ;<br>• un montant de 1e308 donne « -∞ $ » ;<br>• une date de départ mal tapée (0202) déclenche 1 827 requêtes TikTok ;<br>• un montant enregistré comme texte fausse le calcul (« NaN % »). | CONFIRMÉ | Paiements, Sécurité, Navigateur |
| **M4** | Saisie perdue. Le formulaire de paiement est reconstruit au premier re-render : le montant et la note s'effacent. Tant qu'un champ a le focus, l'écran ne se met plus à jour (Pixels, Claude) et le changement d'onglet est bloqué. | CONFIRMÉ (capture s21) | Navigateur, Sécurité |
| **M5** | Devises : tout s'affiche en « $ » hors de l'onglet Paiements, et des devises différentes s'additionnent (EUR + USD). Les comparaisons de budget et de coût mélangent aussi les devises. | CONFIRMÉ | Navigateur, Temps, Paiements |
| **M6** | Regroupement des clients (`key()`) :<br>• « Zara 2 » et « Zara 30 » sont fusionnés ;<br>• « Anesthesia Shop » devient « anes » ;<br>• « New Look » et « Face Look » sont fusionnés ;<br>• l'arabe n'est pas normalisé (hamza).<br>Cela fausse le budget habituel, la médiane et les totaux sur 90 jours. | CONFIRMÉ | Données |
| **M7** | Les ad sets `WITH_ISSUES` et `IN_PROCESS` qui dépensent sont exclus des sponsors. Aucune alerte d'erreur au niveau de l'ad set. | CONFIRMÉ | Données |
| **M8** | TikTok :<br>• seuls les groupes Smart+ sont lus, les groupes classiques sont invisibles ;<br>• un budget au niveau campagne donne 0 ;<br>• `ttList` s'arrête sans `page_info` ;<br>• les fenêtres « 7 jours » diffèrent entre la carte et le détail. | CONFIRMÉ (logique), À VÉRIFIER (vraies données) | Données |
| **M9** | `perDay` sur budget global :<br>• si la fin est avant le début, le budget global est pris pour un budget **par jour** ;<br>• sans date de fin, aucune surveillance ;<br>• ce qui est déjà dépensé n'est pas déduit. | CONFIRMÉ | Temps |
| **M10** | Claude : les données envoyées, coupées à 200 000 caractères, donnent un **JSON invalide**, et les paiements disparaissent. Les noms de pubs, écrits par des tiers, partent tels quels dans le prompt. L'étiquette « Vérifiée par un 2ᵉ agent » surestime son indépendance : il reçoit les mêmes données. | CONFIRMÉ | Sécurité |
| **M11** | Curseur Meta répété dans `ads_get_ad_accounts` : boucle sans fin, plus de 5 000 appels. | CONFIRMÉ | Données |
| **M12** | Registre :<br>• opérations datées avant la date de départ ignorées sans marque ;<br>• solde de départ écrasé sans historique ;<br>• aucune trace (date de création), aucune annulation ;<br>• si la lecture échoue, tous les comptes passent « À configurer », et une nouvelle saisie écrase les vrais soldes ;<br>• aucune règle de validation côté base. | CONFIRMÉ, CODE | Paiements, Sécurité |

### Basses

- **B1** : le total « Dette estimée » est net des avances. Exemple : +500 et −200 donnent 300 au lieu de 500 dû. *(Paiements)*
- **B2** : le badge et les tuiles ne correspondent pas (7 contre 6), car l'alerte de seuil n'a pas de tuile. De plus, un groupe rejeté est compté deux fois (Erreur + Ne consomme pas). *(Navigateur)*
- **B3** : quand `claude.use('mcp'|'db'|'sample')` est rejeté, l'erreur n'est pas gérée : la page affiche « Ouverture du registre… » à l'infini. *(Navigateur)*
- **B4** : accessibilité.
  - Les onglets n'ont ni `tabpanel`, ni `aria-controls`, ni navigation aux flèches.
  - L'onglet Claude n'est pas sélectionné.
  - `#maj` est annoncé en rafale.
  - Le `<select>` est reconstruit à chaque rendu.
  - Les boutons « Supprimer » n'ont pas de libellé.
  - L'état ouvert des `<details>` du détail est perdu.

  *(Navigateur)*
- **B5** : la copie sur le téléphone (localStorage) contient les noms de clients et les dépenses en clair jusqu'à minuit. Elle échoue sans rien dire si elle dépasse le quota. *(Données, Sécurité)*
- **B6** : divers.
  - « il y a 999 h » quand la date de début est absente.
  - `hhmm` se trompe de minute sur 671 cas sur 1 440 (latent).
  - `num('1,234.50')` donne 1.
  - `friendly(null)` affiche « null ».
  - Identifiants d'opération non uniques en théorie.
  - TikTok mélange les objectifs (messages, ventes) dans la médiane des coûts.

### À vérifier sur un vrai iPhone ou avec les vraies API

1. Dates Meta au format `+0100` (sans deux-points) sous Safari : risque de C3 sur iPhone.
2. Expression régulière `(?<=…)` dans `key()` : **page blanche sur iOS antérieur à 16.4**.
3. Changement d'onglet quand un champ a le focus, sur iOS.
4. Limite de `object_ids` côté Meta : le code envoie 400 identifiants par requête.
5. `until` dans le futur selon le fuseau du compte.
6. Présence des taxes dans `amount_spent`.

### Ce qui a été testé et fonctionne

- Aucun XSS : tout est écrit en `textContent`.
- Les outils déclarés sont tous en lecture seule.
- L'absence de `window.claude` est gérée proprement.
- Le compte non activé affiche un message clair.
- Les erreurs réessayables sont bien réessayées.
- 2 000 ad sets se chargent en moins de 5 s.
- Les filtres sont cohérents.
- La saisie dans la recherche pendant le chargement est conservée.
- Aucun débordement, cible trop petite ni contraste insuffisant à 320, 360 et 390 px, en clair comme en sombre.
- Le calcul du seuil à 98 % puis 100 % est correct.
- La sérialisation des Map pour la copie sur le téléphone fonctionne.

---

## 3. Plan de correction

Les lots se suivent dans cet ordre. Chacun se termine en relançant `audit/tests/`, puis les tests correspondants passent du vert attendu au rouge actuel.

### Lot 0 : filet de sécurité (½ jour, impact maximal)
Objectif : l'application ne peut plus ni geler ni devenir blanche.
1. Dans `call()`, ajouter `withTimeout(callTool, 45 s)`, avec une erreur réessayable.
2. Envelopper `loadAll` dans `try{…}finally{loading=false; refresh actif; render()}`.
3. `render()` appelle `renderInner()` dans un `try/catch`. En cas d'erreur, afficher une note « Erreur d'affichage » au lieu d'un écran vide.
4. Ajouter un parseur de dates sûr `T(s)`, qui renvoie `null` si la date est invalide et normalise `+0100` en `+01:00`. L'utiliser dans `row()`, `model()`, `ttDate()` et les pixels.
5. Ajouter `.catch` sur les trois `claude.use()`, avec un message explicite (B3).
6. Borner les curseurs : 10 pages au maximum, et arrêt si le curseur se répète (M11). Ajouter la garde `isNaN` sur les heures (C7).
7. Remplacer le lookbehind de `key()` par une version compatible avec iOS 15.

### Lot 1 : alertes justes (1 à 2 jours)
1. **C1** : 2ᵉ lecture des ad sets ACTIVE démarrés depuis moins de 48 h, sans filtre de dépense, versée dans `fresh`. Alerte « Sans dépense depuis 7 j » avant d'écarter un vieux sponsor.
2. **C6** : `offsetHours = Math.round((alger.h − compte.h)×4)/4`, sans le terme de jour. Calculer `today`, `yesterday` et `until` dans le fuseau du compte.
3. **C7** : référence de dépense = budget, sinon médiane sur 7 jours. Alerte « Arrêt » aussi pour un sponsor démarré aujourd'hui. Lire le budget campagne (CBO, Smart+).
4. **M7** : `running` inclut `WITH_ISSUES` et `IN_PROCESS`. Ajouter une alerte d'erreur au niveau de l'ad set.
5. **C8** : un masquage expire au bout de 72 h ou dès que l'état change. La clé inclut le statut et le jour.
6. **B2** : ajouter une tuile « Paiements », ou exclure l'alerte de seuil du badge. Supprimer « Ne consomme pas » quand la diffusion est en erreur.
7. **M9** : `perDay` renvoie 0 si la fin est avant le début ou invalide. Pour un budget global : (budget − déjà dépensé) / jours restants.

### Lot 2 : données fiables (1 à 2 jours)
1. **C4** : en cas d'échec, garder les données précédentes marquées « données de HH:MM ». `save()` ne supprime jamais un compte déjà enregistré. Réessayer aussi les limites de débit renvoyées dans la réponse.
2. **C5** : garder l'ancien `state.tt` en cas d'échec et marquer `a.tt=true` sur les données. Ne lancer `loadRest` que pour les comptes Meta.
3. **M1** : rafraîchissement automatique toutes les 10 min, et au retour sur l'onglet (`visibilitychange`). `model()` utilise l'horodatage des données comme « maintenant ». Le cache des refus passe à 5 min. Afficher l'heure de lecture de chaque compte.
4. **M8** : lire aussi les groupes TikTok classiques. Rendre `ttList` robuste sans `page_info`. Aligner les fenêtres de dates.
5. **B5** : la copie sur le téléphone ne garde que l'utile, avec `removeItem` en cas de dépassement du quota.

### Lot 3 : paiements exacts (1 à 2 jours)
1. **M2** : tout calculer en **centimes entiers**. Le seuil est atteint si `dueC >= seuilC`. Le pourcentage vaut `floor(dueC×100/seuilC)`.
2. **C9** : `queryable = tt || mcp !== false`. Tant que la liste des comptes n'est pas lue, la dette est « en calcul », jamais « manuelle ».
3. **C10** : afficher une alerte « Dette non calculée (compte X) » quand un seuil existe. Ajouter un délai maximum et une relance à `loadSpend`. Si les paiements ou le solde de départ n'ont pas pu être lus : bloquer les formulaires, et aucune dette affichée.
4. **M1 (dette)** : « Actualiser » force la relecture de la dépense, et chaque entrée du cache a une durée de vie de 5 min.
5. **M3** : un paiement doit être supérieur à 0. Une date doit être au plus aujourd'hui, au format `AAAA-MM-JJ`. Un montant doit être fini et inférieur à 10 millions. La date de départ doit être entre 2015 et aujourd'hui. Convertir les montants en nombres à la lecture.
6. **M12** :
   - opérations avec `createdAt` et suppression logique (`deleted:true`) ;
   - historique des soldes de départ ;
   - marque « non comptée (avant le départ) » ;
   - confirmation avant d'écraser un solde ;
   - règles de base (types, bornes).
7. **B1** : afficher séparément le dû brut et les avances. **M5** : `money(x, curOf(compte))` partout, avec des totaux groupés par devise.

### Lot 4 : confort et finitions (1 à 2 jours)
1. **M4** : garder les brouillons des formulaires dans `state.drafts` et les réinjecter au rendu. Faire `blur()` dans `setTab`. Mettre à jour localement les Pixels et Claude au lieu de bloquer tout le rendu.
2. **M6** : nouvelle fonction `key()` qui compare au premier mot, retire seulement le numéro final et normalise l'arabe. Ajouter une table d'alias modifiable (voir le plan de développement).
3. **M10** : JSON toujours valide, grâce à une réduction progressive des listes. Noms limités à 80 caractères et nettoyés des caractères de contrôle. Données encadrées dans `<data>…</data>`. Étiquette « relue par une 2ᵉ passe » au lieu de « vérifiée ».
4. **B4** : accessibilité (`tabpanel`, flèches, `aria-label` des « Supprimer », `#maj` moins bavard). **B6** : divers.

**Total estimé** : 5 à 8 jours de travail.
Pour la vérification, relancer `audit/tests/` à chaque lot et tester sur un vrai iPhone après les lots 0 et 4.

---

## 4. Réduire les tokens envoyés à Claude (votre question)

Vous demandiez s'il faut compresser ou encoder les données Meta. **Pas en gzip ni en base64**, car Claude ne lit pas le gzip, et le base64 coûte *plus* de tokens qu'il n'en économise tout en dégradant la compréhension.
Il faut plutôt les compresser *sémantiquement*. J'ai mesuré sur un instantané réaliste de 60 sponsors, 40 clients, 12 alertes et 9 comptes :

| Format envoyé à Claude | Taille | Tokens (≈) | Gain |
|---|---|---|---|
| JSON actuel (`snapshot()`) | 21 796 caractères | ≈ 6 800 | — |
| **Tableau compact** | 6 437 caractères | ≈ 2 000 | **−70 %** |
| **Pré-agrégé selon la question** | 1 527 caractères | ≈ 480 | **−93 %** |
| gzip + base64 | 3 948 caractères | plus que le compact, **illisible** | ✗ |

Le nombre de tokens est estimé à environ 3,2 caractères par token. Le gain relatif est fiable, la valeur absolue l'est moins.

Ce qu'il faut faire, du plus rentable au moins rentable :

1. **Laisser Claude demander ce qu'il veut (`tools`).** L'API de la page permet de passer à `sample()` des fonctions de la page, par exemple :
   - `lire_alertes()` ;
   - `lire_sponsors({compte, client, tri, limite})` ;
   - `lire_paiements()` ;
   - `lire_detail(sponsor)`.

   Au lieu d'envoyer tout l'instantané à chaque question, on n'envoie qu'un résumé d'environ 200 tokens. Claude appelle ensuite la fonction utile. Pour « Combien je dois ? », il ne lit que les paiements. C'est le plus gros gain, et c'est aussi plus fiable : la réponse porte sur des données ciblées.
2. **Format tabulaire au lieu d'objets JSON.** Les noms de colonnes sont déclarés une fois, avec une ligne par sponsor (`cli|cpt|budj|auj|hier|res|cpr|debut|fin`). Les comptes et les clients sont référencés par un **numéro** défini dans un petit dictionnaire en tête.
3. **Nettoyer** :
   - arrondir au centime ;
   - retirer les `null` et les champs vides ;
   - dates courtes (`12-15`) ;
   - noms limités à 80 caractères (c'est aussi une protection contre l'injection de prompt) ;
   - ne pas envoyer les identifiants de pixels, sauf si la question les vise.
4. **Pré-calculer dans la page.** Les médianes, les écarts et les alertes sont déjà calculés : n'envoyer que les conclusions chiffrées, pas les listes brutes.
5. **Choisir la taille du modèle** (`modelTier`). Prendre `quick` pour les questions simples (« qui ne consomme pas ? ») et `default` pour l'analyse. Note : l'option `cache` de la page rejoue seulement une réponse identique pendant 5 minutes. Ce n'est pas un cache de prompt, donc elle ne réduit pas le coût d'une nouvelle question.
6. **Historique de discussion.** Garder les 4 derniers échanges au lieu de 9, et ne pas renvoyer l'instantané dans les messages suivants quand les données n'ont pas changé.

Pour l'analyse d'un sponsor (`anaData`), appliquer le même format tabulaire, avec au plus 10 ad sets et 15 pubs triés par dépense. Le 2ᵉ agent (vérification) peut recevoir seulement l'analyse et les chiffres cités, au lieu de toutes les données.

---

## 5. Plan de développement (après les corrections)

**Phase A : fiabilité visible (semaine 1, en même temps que les lots 0 à 2)**
- **Fraîcheur de chaque chiffre** : badge « lu à HH:MM » par compte, rafraîchissement automatique, et données périmées affichées en gris.
- **Journal des erreurs de lecture** : nouvel écran qui liste ce qui n'a pas été lu et pourquoi, avec un bouton « réessayer ce compte ».
- **Tests automatiques** : intégrer `audit/tests/e2e` comme test de non-régression, à lancer avant chaque publication.

**Phase B : paiements de niveau compta (semaine 2)**
- Journal d'audit en ajout seul (qui, quand, avant et après), suppression logique et annulation.
- Historique de la dette par jour (courbe), et projection « seuil atteint dans ~X h » à partir du rythme de dépense du jour.
- Export CSV des opérations et du relevé par compte et par période.
- Multi-devise propre, avec un taux de conversion saisi pour un total en une seule monnaie.
- Règles de la base : types, bornes, champs autorisés.

**Phase C : clients et alertes intelligentes (semaine 3)**
- **Table d'alias des clients**, modifiable dans l'application (« Zara 2 » est un client différent de « Zara 30 »), à la place de la liste figée dans le code.
- Seuils d'alerte réglables (par exemple 1,5× ou 0,5×, délai d'arrêt) par client ou par compte.
- Alertes « fin proche » et « mauvais résultat » comparées **par objectif et par devise**.
- Surveillance du budget au niveau campagne (CBO, Smart+) et des groupes TikTok classiques.

**Phase D : Claude économe et utile (semaine 3 à 4)**
- Passage aux **`tools`** et au format compact (section 4), soit 70 à 93 % de tokens en moins.
- Résumé quotidien automatique à l'ouverture (« 3 choses à faire aujourd'hui »), avec `modelTier: quick`.
- Analyse « mauvais résultat » : une seule passe, plus une vérification légère qui ne relit que les chiffres cités.

**Phase E : architecture (en continu)**
- Découper le fichier unique de 1 300 lignes en modules : lecture, modèle, vues, paiements, Claude. Les fonctions pures (temps, dette, `key`) deviennent testables directement.
- Mettre sous test les fonctions pures de chaque module : celles des lots 0 à 3 en premier.
