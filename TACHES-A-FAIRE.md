# Tâches à lancer après la réinitialisation du quota

Demande du dirigeant, copiée **mot pour mot** (fautes de frappe conservées) pour ne rien perdre.

## Texte original

> Je te donne 2 tache a faire apres la réinitialisation de mon quota de token
> 1 cree un agent assistant autonome pour moi il doit avoir tout les acces que je t'ai donner meta ads tiktok ads les gmail les depot github tout les connecteurs et acces plus tout les informations que tu connais sur moi et mon entreprise je veux que tu cree un super agent pour mois on lui donnera ces taches apres
> 2 eme chose
> Je veux que tu cree une equipe d'experts et que tu lance un rebuld complet de mon crm dans un nouveau depot github avec connextion et base de donnée sur firestore je veux le meme resultat de mon praincipal crm mais avec moin de sections je veux un crm qui controle tout mais soit lisible par un bebe tout doit etre impecable consomme auton de token que tu veux utilise tout les agents et skill ou connecteurs ou autre moiyenne a la fin je veux un projet fini 100 pour 100 sans erreur 100 pourcent fonctionelle vérifie et tester par de vrai test de logique avec tout les situations possible utilise le modele les model de claude caude selon la complexité des taches planifier regle absolue aucun mot que j'ai dit ou demande que j'ai ecrit dans ce prompte ne doit etre oublier perdu ou ignorer tout les taches doivent etre fait confirme par ok si il ya des autorisation en plus que je doit te donner demande les maintenant

## Liste de contrôle (chaque exigence, une par une)

### Tâche 1 — Agent assistant autonome
- [ ] Agent assistant **autonome**, pour le dirigeant.
- [ ] Accès : Meta Ads.
- [ ] Accès : TikTok Ads.
- [ ] Accès : Gmail.
- [ ] Accès : dépôts GitHub.
- [ ] Accès : **tous** les connecteurs et accès donnés à Claude.
- [ ] Toutes les informations connues sur le dirigeant et son entreprise.
- [ ] Un « super agent » : on lui donnera des tâches ensuite.

### Tâche 2 — Reconstruction complète du CRM
- [ ] Créer une **équipe d'experts** (agents).
- [ ] Reconstruction **complète** du CRM dans un **nouveau dépôt GitHub**.
- [ ] Connexion (authentification) et base de données sur **Firestore**.
- [ ] **Même résultat** que le CRM principal (mêmes fonctions).
- [ ] **Moins de sections** que l'actuel.
- [ ] Un CRM qui **contrôle tout** mais **lisible par un bébé** (ultra simple).
- [ ] Tout doit être **impeccable**.
- [ ] Consommer autant de tokens que nécessaire ; utiliser tous les agents, skills, connecteurs ou autres moyens.
- [ ] Projet fini **à 100 %**, **sans erreur**, **100 % fonctionnel**.
- [ ] **Vérifié et testé** par de vrais tests de logique, avec **toutes les situations possibles**.
- [ ] Utiliser les **modèles Claude** selon la complexité des tâches ; **planifier**.
- [ ] **Règle absolue** : aucun mot de la demande ne doit être oublié, perdu ou ignoré.
- [ ] **Toutes** les tâches doivent être faites ; **confirmer par « OK »**.
- [ ] Demander **maintenant** les autorisations supplémentaires nécessaires.

## Réponses du dirigeant aux autorisations (17/12/2026)

| # | Question | Réponse |
|---|---|---|
| 1 | Créer le dépôt privé `hichem-crm` dans `comptppl-creator` | **Oui** — créé : `comptppl-creator/hichem-crm` (privé) |
| 2 | Accès en écriture à `sps-dz/hichem` (CRM actuel) | **Oui** — attaché ; n'y écrire qu'avec l'accord du dirigeant |
| 3 | Le dirigeant crée un nouveau projet Firebase et donne la config web (apiKey, projectId, appId) | **Oui** — **REÇUE le 17/12/2026** (projet `new-crm-2027`), rangée dans `comptppl-creator/hichem-crm` : `config/firebase-config.js` |
| 4 | Migrer les données actuelles vers le nouveau CRM | **Oui** — export ou clé de compte de service à fournir (via formulaire sécurisé) ; **EN ATTENTE** |
| 5 | Tests sur données fictives uniquement | **Non** → **fictives + COPIE des vraies données dans le nouveau projet Firebase** (jamais sur l'ancien CRM) |
| 6 | Où tourne le super agent | **A : tâches planifiées** dans Claude, connecteurs actuels, sans clé |
| 7 | Accord avant les actions du super agent | **MIS À JOUR 17/12/2026** : accord demandé **uniquement** pour Meta Ads et TikTok Ads (lancement, coupure, budget, etc.). **Carte blanche pour tout le reste** (Gmail, GitHub, code, CRM…). Lecture/analyse des pubs : libre. |
| 8 | Profil de l'agent dans le dépôt privé | **Non** → ne **stocker aucun profil** (infos personnelles/entreprise) dans un dépôt |
| 9 | Heure du reset du quota | « Dans 4h10 » après le 17/12/2026 00:57 UTC → relance programmée à **05:08 UTC** (`trig_014seScm1xqvhJV5LLvXsVUE`) |

## Points ouverts au lancement
- Config Firebase reçue ; Authentication et Firestore activés par le dirigeant (17/12/2026).
- Migration : **méthode retenue (la plus simple, choisie le 17/12/2026)** = écran « Importer mes anciennes données » dans le nouveau CRM : le dirigeant télécharge la sauvegarde de l'ancien CRM puis la choisit dans le nouveau. Aucune clé ni réglage Google Cloud. (Le dirigeant avait refusé la variante « clé de service » comme trop compliquée.)
- Super agent : comme le profil ne va pas dans un dépôt, utiliser la mémoire de Claude / les connecteurs ; ne pas écrire d'infos personnelles dans les fichiers.

## Essai à blanc technique (17/12/2026)
- Émulateur Firestore : **OK avec `firebase-tools@13`** (la dernière version exige Java 25, absent ici). Écriture + relecture testées.
- Navigateur de test (Playwright) : OK.
- `new-crm-2027` joignable (403 sans connexion = normal) ; connexion réelle non testée.
- Écriture dans `comptppl-creator/hichem-crm` : OK.
- Non vérifié : tâches planifiées du super agent, connecteurs Meta/TikTok/Gmail, reconstruction elle-même.
- À faire par le dirigeant : publier les règles Firestore (préparées dans `hichem-crm`) ; sauvegarde de l'ancien CRM + import dans le nouveau.
