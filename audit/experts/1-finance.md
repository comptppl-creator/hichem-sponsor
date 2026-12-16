# Audit argent : sponsors/index.html (expert 1 : comptabilité et trésorerie)

Fichier audité : /home/user/hichem-sponsor/sponsors/index.html (1763 lignes, non modifié).
Tests : /tmp/claude-0/s/558785758643/scratchpad/expert1/audit1.js. Lancement : `cd /home/user/hichem-sponsor/audit/tests/e2e && node /tmp/claude-0/s/558785758643/scratchpad/expert1/audit1.js [S1 S2 …]`.
Le script injecte des pannes dans la base (lecture ou écriture refusée par collection) en enveloppant `claude.use('db')`.
Horloge fixée au 15/12/2026 à 14:00 (Alger).

## Ce qui est juste (vérifié)
- Supprimer puis restaurer un paiement : la carte récupère puis reperd l'argent (S2 : 100 → 1000 → 100 $). `createdAt` est conservé à la restauration, ce qui est cohérent avec `after()`.
- Calcul de la dette en centimes. Seuil atteint pile à 900,00. Pas d'écart d'arrondi trouvé (cents(), Math.round(x*100)).
- Le double appui sur « Ajouter » d'un paiement ne crée qu'un paiement (S14 : 1), grâce à `go.disabled`.
- Dépense TikTok découpée en tranches de 365 jours, sans chevauchement.
- Vérifié sur le vrai connecteur Meta : il n'expose ni `balance` ni `funding_source_details` (`ads_get_field_context` les renvoie dans unknown_fields). Le journal d'activité d'ecom 1 ne contient aucun événement de facturation. **L'application ne peut donc pas détecter seule un prélèvement** : il faut une saisie ou une confirmation de l'utilisateur (voir l'option 2).

## CRITIQUE

### C1. Prélèvement déduit deux fois si le solde de la carte a été corrigé après le débit (le cas de la plainte « ecom 1 »)
Démarche naturelle : Meta prélève 900 $ à 08:00. Vers 13:00, l'utilisateur voit 1000 $ sur Bybit et corrige le solde (since = aujourd'hui, at = 13:00). Ensuite, il clique sur « Meta a prélevé ». Le paiement est daté d'aujourd'hui avec createdAt = 14:00, donc `after()` (l. 1119) le compte. Il est retiré une 2e fois.
Preuve S1 : avant 1 000,00 $, après « Meta a prélevé » **100,00 $** (le relevé réel indique 1000 $).
Même défaut pour les recharges : un mouvement de carte est toujours daté d'aujourd'hui (l. 1206) et n'a pas de champ date.
L'inverse existe aussi (M5). La règle « date + heure de saisie » ne peut pas savoir si le débit était déjà dans le solde saisi.
**Correction** (l. 1119-1127 et formulaire de paiement l. 1301-1324) : demander à l'utilisateur et enregistrer la réponse.
```js
// formulaire de paiement, avant l'enregistrement :
const c=state.cards[card.value];
if(c&&dv<=today()&&dv>=c.since&&c.since===today()&&rec.cardIn===undefined){
  // afficher : « Le solde Bybit saisi aujourd'hui à HH:MM contient-il déjà ce prélèvement ? [Oui] [Non] »
  // Oui → rec.cardIn=true ; Non → rec.cardIn=false
}
// cardBalance :
const counted=(c,o)=>o.cardIn===true?false:o.cardIn===false?(o.createdAt||0)>=(c.at||0):after(c,o);
```
Ajouter aussi une date aux mouvements de carte, avec la même question. Afficher « Solde saisi le 15/12 à 13:00 » sur chaque carte.
Risque : faible. Les anciens paiements gardent `after()`. Il y a une question de plus, mais seulement le jour où le solde a été saisi.

### C2. « Non enregistré » alors que le paiement est enregistré, puis doublon à la 2e saisie
Dans `write()` (l. 1135), le paiement est écrit (`ops.set`), puis le journal (`audit`). Si le journal échoue, le message dit « Non enregistré », alors que le paiement est déjà en base.
Preuve S5 (écriture du journal refusée) : « Non enregistré : quota audit », 1 paiement en base, carte à 100 $. À la 2e saisie : 2 paiements, carte à **−800 $**, dette sous-estimée de 900.
Même défaut pour les cartes (l. 1203), les mouvements (l. 1207), les seuils et le solde de départ.
**Correction** :
1. Écrire le journal à part : `try{await audit(...)}catch(e){formMsg='Enregistré (journal non écrit)'}`.
2. Rendre la saisie idempotente : un identifiant par brouillon, `const id=state.drafts[dk+'id']||=uid()`, réutilisé à chaque essai et effacé par `clearDrafts`. Un nouvel essai réécrit le même document au lieu d'en créer un 2e.

Risque : très faible.

### C3. Erreurs de lecture des collections cards et cardops ignorées : total USD faux sans aucun message
`onSnapshot(..., ()=>{})` aux l. 1749 et 1750.
Preuve S3 : normal 600 $. Si cardops est illisible : **100 $**, la recharge de 500 est perdue, et la zone de notes reste vide. Si cards est illisible : « USD disponible : saisir les cartes ». L'utilisateur ressaisit alors des soldes, ce qui remet `since`/`at` à zéro et cache l'historique.
Le total s'affiche aussi avant la lecture de cardops : `dbReady` n'attend que billing et ops.
**Correction** : utiliser `fail('cards')` et `fail('cardops')` pour remplir `state.cardsError`. Ajouter `need.cards` et `need.cardops`. Tant que les deux ne sont pas lues sans erreur, `usdTotal()` renvoie null : en-tête « USD : non lu », note dans la section Cartes, formulaires des cartes bloqués.
Risque : faible.

## MOYEN

### M1. « Meta a prélevé » préremplit la dette au moment du clic, pas le montant prélevé
Dans `charged()` (l. 1109, appelée l. 929 et l. 1311), le montant prérempli est `due`. Ce montant inclut la dépense faite après le prélèvement.
Preuve S13 : alerte « 950 $ dû sur 900 $ », préremplissage **950**, alors que Meta prélève environ le seuil (900). Si l'utilisateur valide : dette « 0,00 $ Soldé » au lieu de 50 $, et carte à 50 $ au lieu de 100 $. La prochaine alerte de seuil arrive aussi 50 $ trop tard.
**Correction** : `const th=state.limits[id]&&state.limits[id].threshold; const v=th&&due>th?th:due;`. Afficher « Meta prélève en général le seuil (900 $) ; dette actuelle 950 $ ; mettez le montant du relevé ».
Risque : faible. Le montant exact reste à vérifier sur le relevé.

### M2. Une devise inconnue est traitée comme de l'USD
`curOfAcc` (l. 1122) renvoie 'USD' quand le compte n'est pas dans la liste, par exemple si TikTok n'est pas lu, pendant le chargement, ou si la liste Meta est illisible (`curOf`, l. 532, renvoie aussi 'USD' par défaut).
Preuve S4 : un paiement de 300 € sur le compte TikTok 7002 (EUR) est exclu quand TikTok est lu (1000 $). Si TikTok n'est pas lu : **700 $**.
**Correction** : enregistrer la devise avec chaque paiement (`rec.cur=a.cur`, l. 1322) et utiliser `o.cur||curOfAcc(...)`. Si la devise reste inconnue, ne pas déduire et marquer le total « partiel ».
Risque : faible.

### M3. Solde de départ saisi en cours de journée : la dépense du jour est comptée deux fois
Le libellé (l. 1347) demande le « solde dû au matin de cette date ». En pratique, l'utilisateur recopie le montant affiché par Meta à l'instant de la saisie.
Preuve S7 : Meta affiche 300 $, dont 40 $ dépensés aujourd'hui. Avec ce solde saisi aujourd'hui, la page affiche **340 $**.
**Correction** : proposer « solde affiché maintenant ». À l'enregistrement, garder `base` = dépense depuis `since` lue à cet instant (refuser si la dépense n'est pas lue), puis `due = opening + spend − base` dans `balance()` (l. 1094).
Risque : moyen. Le retard de Meta sur la dépense se retrouve dans `base`, mais l'écart reste de l'ordre de quelques minutes de dépense.

### M4. Double appui sur « Ajouter » d'un mouvement de carte : recharge comptée deux fois
Formulaire l. 1203-1208, sans désactivation du bouton. Preuve S6 : 2 mouvements, 200 $ au lieu de 150 $.
**Correction** : verrou dans `write()` (`if(state.writing)return; state.writing=true; … finally state.writing=false`), plus l'identifiant de brouillon de C2.
Risque : nul.

### M5. Paiement par carte non déduit, sans aucune indication
Un paiement daté avant le solde de la carte n'est pas déduit, ce qui est logique. Mais la ligne du compte affiche « 2026-12-14 · Bybit » comme s'il l'était, et la carte n'en parle pas.
Preuve S10 : la carte reste à 1000 $ et rien ne l'explique.
Si le débit est réellement passé après la lecture du solde (opération en attente), c'est un oubli invisible.
**Correction** : sur la ligne du compte, ajouter « · non déduit de Bybit (antérieur au solde saisi le …) ». Dans la carte, ajouter « N paiement(s) non déduit(s) » et pouvoir les déduire (même `cardIn` que C1).
Risque : nul.

### M6. Avoir ou remboursement Meta non recrédité sur la carte
Le type « frais » n'a pas de champ carte (l. 1303), et `cardBalance` ne prend que les paiements.
Preuve S11 : un avoir de −50 $ remboursé sur Bybit laisse la carte à 1000 $.
**Correction** : afficher le champ carte aussi pour un frais négatif. Dans `cardBalance`, ajouter `+` les frais négatifs qui ont une carte.
Risque : faible.

## MINEUR
- m1. Les mouvements de carte supprimés ne sont jamais visibles ni restaurables : `cardOpsDeleted` n'est pas affiché (S9). Le journal des cartes (`audit` 'carte:…') n'est jamais affiché, car il est filtré par compte et `ACTIONS` ne connaît pas ces actions. Correction : bloc « Supprimés » avec « Restaurer », copié de l. 1335-1345, et journal affiché dans la carte.
- m2. « Corriger le solde » avec la même valeur ne demande aucune confirmation, mais remet `since`/`at` à zéro et vide l'historique (S8 : 1 ligne → 0). L'historique d'avant la correction n'est plus accessible nulle part. Correction : ne rien écrire si `|x−b.bal|<0.005`. Mieux : un mouvement « Ajustement » plutôt qu'une remise à zéro (option 3).
- m3. L'outil `lire_cartes` (l. 1519) prend les 5 derniers éléments d'une liste non triée (S12 : l'ordre sort « 12-13, 12-14, 12-15, 12-14, 12-11 », et des recharges récentes disparaissent). Il annonce aussi « total 0 USD » quand aucune carte n'a de solde. Correction : trier par date et createdAt, `slice(0,5)`, et total vide si `set=0`.
- m4. Le bouton « Meta a prélevé » s'affiche aussi pour les comptes TikTok (l. 929 et 1309). Correction : libellé selon la plateforme.
- m5. L'historique d'une carte est limité à 15 lignes sans le signaler.
- m6. `after()` compare `createdAt` et `at`, qui peuvent venir de deux appareils dont les horloges diffèrent. Effet limité au jour même.
- m7. Un virement entre cartes (Bybit → Bybit mom) se fait en deux saisies sans lien. Si l'une manque, le total USD est faux, et les frais de virement ne sont pas prévus (option 4).

## Options fonctionnelles (par valeur décroissante)
1. **Carte par défaut par compte et alerte « carte insuffisante »** : si le solde de la carte est inférieur au seuil restant (ou au prochain prélèvement prévu), alerter avant l'échec du paiement, qui peut mener à la désactivation du compte. Préremplir aussi cette carte dans « Meta a prélevé ».
2. **Prélèvement probable en un geste** : quand la dette atteint le seuil, Meta a presque certainement prélevé. Afficher « Prélèvement probable de 900 $ sur Bybit : Confirmer / Corriger le montant ». Pas de détection automatique possible avec ce connecteur (vérifié).
3. **Rapprochement avec le relevé** : saisir le solde réel de la carte. L'écart avec le solde calculé devient un mouvement « Ajustement » visible, au lieu d'une remise à zéro. Pouvoir aussi pointer chaque paiement comme « vu sur le relevé ».
4. **Virement entre cartes** (opération liée, avec frais) et **achat d'USDT avec le cours en DZD**, pour connaître le coût réel en dinars.
5. **Autonomie de trésorerie** : nombre de jours couverts = USD disponible / budget USD par jour en cours. Donner aussi la date estimée du prochain prélèvement par compte.
6. **Frais en % par carte** (RedotPay, Bybit…), appliqués automatiquement aux paiements.
7. **Export CSV mensuel** par carte et par compte. Option de refacturation client (dépense par client × marge).
8. **Journal des cartes** visible, avec restauration des mouvements (complète m1).
