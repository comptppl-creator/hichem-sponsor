# Reprise de discussion — CRM : Studio (clients et dettes) + Suivi pub

Dernière mise à jour : 14/12/2026

## Où est le code

| Dépôt | Contenu |
|---|---|
| `sps-dz/hichem` | **Le CRM** (Sponsor Manager) et la plateforme studio (`studio/`). Tout le travail ci-dessous est ici. |
| `comptppl-creator/hichem-sponsor` | Le site vitrine Hicham Sponsoring + tracking (pas de clients, pas de dettes). Contient ce fichier. |

Projets Firebase :
- **CRM** : `sponsor-test-20c6b` (`assets/js/firebase-init.js`).
- **Site studio** : `sponsorhichem` (`studio/web/lib/firebase.js`). Les demandes y sont lisibles seulement par l'équipe du studio (compte Google).

## La demande

1. Les personnes qui réservent sur le site du studio doivent entrer dans la **liste clients** du CRM avec un **badge Studio**.
2. Le **reste à payer** : c'est moi qui le saisis.
3. S'ils n'ont pas encore payé, je dois les trouver dans **Dettes** et pouvoir les **relancer**.

## Décisions prises

| Question | Décision |
|---|---|
| Où saisir le reste ? | **Dans le CRM** : bouton « Encaisser le reste ». L'argent entre dans la caisse choisie, la dette baisse. |
| Quand le client entre dans le CRM ? | **Après l'acompte confirmé** dans Studio équipe (pas dès la demande). Les demandes sans acompte restent dans la cloche, comme avant. |
| L'acompte | Reste compté dans **Studio équipe**, pas dans les caisses du CRM (comme avant). |
| Dette | **Reste = total − acompte**. Prix corrigé ou annulation dans Studio équipe : seule la différence est appliquée. |

## Ce qui a été fait

- **Pull request #5** fusionnée dans `main` de `sps-dz/hichem` : https://github.com/sps-dz/hichem/pull/5
  - Déploiement GitHub Pages terminé sans erreur.
- **Règles Firestore du CRM publiées** (collection `studioSiteLinks`) — vérifié : la collection répond, une collection inconnue est toujours refusée.

### Fichiers

| Fichier | Rôle |
|---|---|
| `assets/js/studio-crm-link.js` (nouveau) | Le cœur : relie chaque demande confirmée à un client du CRM, crée la dette, bouton « Encaisser le reste », message de relance « réservation au studio ». |
| `assets/js/studio-site-sync.js` | Appelle le module à chaque mise à jour des demandes ; affiche reste + bouton sur les réservations du site ; compte les paiements CRM dans « Reste à encaisser ». |
| `assets/js/finance-core.js` | Mode « Nouveau départ » : la dette studio entre dans le recalcul (`StudioCrm.addDebtDeltas`). |
| `assets/js/ui-render.js`, `assets/js/crm.js` | Badge **Studio** dans les listes clients ; taper « studio » dans la recherche filtre ces clients. |
| `assets/js/operations.js` | Dettes & risque : badge, détail « Studio : réf — reste », bouton pièces pour encaisser, message adapté. |
| `assets/js/clientcare.js`, `assets/js/ui-handlers.js` | Relances WhatsApp / Instagram : parlent de la réservation au studio (si le client n'a pas d'autre impayé). |
| `assets/js/crm.js` (fusion de doublons) | Les réservations studio suivent la fiche gardée. |
| `firestore.rules` | Nouvelle collection `studioSiteLinks`. |
| `index.html`, `sw.js` | Chargement du module, versions de cache montées. |
| `tests/crm/studio-crm-link.test.mjs` | 11 tests (`node --test tests/crm/*.test.mjs`), tous réussis. |

### Comment ça marche

- Un document par demande dans `studioSiteLinks` (id `sso_<id de la demande>`), créé **en transaction Firestore** avec la fiche client : même avec le CRM ouvert sur plusieurs appareils, la dette n'est jamais comptée deux fois et la fiche jamais créée en double (même méthode que Sponsor ouvert).
- Client retrouvé par **téléphone** (0555…, +213555…, 00213…) ; sinon nouvelle fiche `client_stu_<9 chiffres>`.
- Le reste encaissé est un **paiement CRM ordinaire** (`appState.payments`, champ `studioOrderId`) → caisse + dette.

## Limites connues

- Le lien se fait seulement quand le **CRM est ouvert et connecté au studio** (« Connecter le studio »). Une confirmation faite CRM fermé est reprise à la prochaine ouverture.
- Si le client a payé le reste puis annule, il garde un **crédit** ; le remboursement est manuel.
- Le reste encaissé dans le CRM **n'apparaît pas** dans le chiffre d'affaires de Studio équipe (option possible : l'y écrire aussi).
- **Pas testé dans un navigateur** par Claude (accès au site et au compte studio impossibles depuis la session).

## État au 12/12/2026

- `studioSiteLinks` : **vide** ; aucun client avec badge Studio pour l'instant (sur les 300 premières fiches lues).
- Normal : il faut ouvrir le CRM connecté au studio, avec au moins une demande dont l'acompte est confirmé.

## Prochaines étapes

1. Ouvrir le CRM, recharger 2 fois, **Rendez-vous studio** → bandeau « Site relié » (sinon « Connecter le studio »).
2. Vérifier : « Reste à payer … » + « Encaisser le reste » sur les réservations confirmées ; badge Studio dans **Clients** (recherche « studio ») ; présence dans **Dettes**.
3. Sans demande confirmée : faire une fausse réservation, confirmer l'acompte dans Studio équipe, tester, puis annuler.
4. Dire « teste » à Claude : il relit la base (`studioSiteLinks`, clients avec `studio: true`) pour confirmer.

### Options proposées, pas encore faites

- Écrire aussi le reste encaissé dans Studio équipe (paiement « Reste ») pour que son chiffre d'affaires soit complet.
- Action GitHub qui publie automatiquement `firestore.rules` (nécessite une clé de compte de service Firebase dans les secrets GitHub).

## Suivi pub (14/12/2026)

Patch `crm-suivi-pub.patch` (fourni tel quel) appliqué sur `main` de `sps-dz/hichem`, **sans rien ajouter ni supprimer** :
- commit `b49f378` « CRM : onglet « Suivi pub » (seuils de paiement avec rappel à 80 %, pixels avec recherche et copie) » ;
- fichiers : `assets/js/pub-suivi.js` (nouveau, 238 lignes) + 1 ligne dans `index.html` (chargement du script) ;
- tests `node --test tests/crm/*.test.mjs` : **25/25 réussis** (meta-mail, quick-client, studio-crm-link) ;
- publié directement sur `main` ; build et déploiement GitHub Pages réussis.

### Ce que fait l'onglet (Gestion → Suivi pub, admin seulement)

- **Seuils de paiement** par compte publicitaire :
  - **Meta** : bouton « Lire Meta » → lit les comptes et le solde dû (lecture seule, avec le token déjà enregistré dans « Comptes Pub ») ;
  - **TikTok** : pas lisible depuis le navigateur → compte et solde dû saisis à la main ;
  - on saisit le seuil ; barre de progression ; alerte à **80 %** (orange) et au seuil (rouge, « à payer ») ;
  - rappel (message) à l'ouverture du CRM, une fois par session, si un compte est à 80 % ou plus.
- **Mes pixels** : recherche par nom ou ID, filtre Meta/TikTok, bouton **Copier** l'ID ; « Lire Meta » récupère les pixels des comptes Meta ; import d'une liste collée (`nom ; ID ; Meta ou TikTok`, une ligne par pixel).
- Données stockées dans les réglages du CRM (`globalConfig.ext.pubSuivi`), synchronisées comme les autres modules : **aucune nouvelle collection ni règle Firestore**.
- Lien vers l'application Claude « Alertes sponsors et TikTok ».

### À vérifier

- Pas testé dans un navigateur par Claude : recharger le CRM 2 fois, ouvrir **Gestion → Suivi pub**, « Lire Meta », saisir un seuil, tester la recherche et la copie d'un pixel.
- Le token Meta doit être enregistré dans « Comptes Pub » sur le même navigateur (il est gardé localement).

## Accès

- Claude a maintenant l'**accès en écriture** à `sps-dz/hichem` (application GitHub Claude installée).
- Claude **n'a plus accès** à `comptppl-creator/hichem-sponsor` (envoi refusé, erreur 403) : ce fichier n'y est pas encore poussé. Pour corriger : https://github.com/apps/claude/installations/select_target → **comptppl-creator** → cocher **hichem-sponsor**.
- Claude **ne peut pas** publier les règles Firebase ni se connecter aux consoles : à faire à la main.
