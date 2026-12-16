# Revue UX : paiements et cartes USD (expert 3, product design et média buying)

Page revue : `/home/user/hichem-sponsor/sponsors/index.html`, non modifiée (identique à `audit/tests/e2e/artifact.html`).
Méthode : parcours Playwright en 390×844, en clair et en sombre, avec la date simulée du 15/12/2026 14:00 à Alger. Le jeu de données contient :
- 3 comptes avec un solde de départ ;
- 2 seuils : ecom 1 (900 $) et la marque (250 $) ;
- Bybit à 600 $ plus une recharge de 300 $ ;
- RedotPay à 85,50 $.

Scripts : `/tmp/claude-0/s/558785758643/scratchpad/expert3/walk.js` et `/tmp/claude-0/s/558785758643/scratchpad/expert3/walk2.js`.

Captures utiles :
- `/tmp/claude-0/s/558785758643/scratchpad/expert3/light-01-alertes.png` : en-tête et bouton USD ;
- `/tmp/claude-0/s/558785758643/scratchpad/expert3/light-02-paiements-full.png` : onglet Paiements, page entière ;
- `/tmp/claude-0/s/558785758643/scratchpad/expert3/dark-02-paiements.png` : premier écran de Paiements, en sombre ;
- `/tmp/claude-0/s/558785758643/scratchpad/expert3/light-04-charge-after-tap.png` : juste après le tap sur « Meta a prélevé » ;
- `/tmp/claude-0/s/558785758643/scratchpad/expert3/light-05-charge-saved.png` : après « Ajouter » (saut de la carte, aucune confirmation) ;
- `/tmp/claude-0/s/558785758643/scratchpad/expert3/light-06-after-save-full.png` : RedotPay à −819,90 $ ;
- `/tmp/claude-0/s/558785758643/scratchpad/expert3/dark-07-carte-bybit.png` : une carte ouverte ;
- `/tmp/claude-0/s/558785758643/scratchpad/expert3/dark-08-alerte-seuil.png` et `/tmp/claude-0/s/558785758643/scratchpad/expert3/light-08-alerte-seuil.png` : alertes de seuil, dont une TikTok libellée « Meta » ;
- `/tmp/claude-0/s/558785758643/scratchpad/expert3/light-09-tiktok-compte.png` : compte TikTok avec le bouton « Meta a prélevé ma carte ».

Aucune erreur JavaScript ni console pendant les parcours. Aucune cible tactile visible ne fait moins de 44 px.

---

## 1. Problèmes d'UX constatés

### Parcours « Meta a prélevé » mesuré de bout en bout (Alertes → enregistrement)

| # | Geste | Constat |
|---|---|---|
| 1 | Tap sur « Meta a prélevé : enregistrer » (alerte) | L'onglet bascule sur Paiements et la page défile jusqu'au champ « Carte ». Le focus y est mis par le code, dans un `setTimeout` de 60 ms. |
| 2-4 | Tap sur le menu « Payé avec quelle carte ? », roue iOS, « OK » | Sur iOS, un `focus()` lancé hors du geste n'ouvre pas la roue (probable). Il faut donc retaper. |
| 5-6 | Tap sur le montant, effacement de 886.85, saisie du montant du relevé | Le montant proposé est la dette calculée (886,85 $), alors que Meta prélève en général le seuil (900 $). |
| 7 | « Ajouter » | Aucune confirmation visible. La carte du compte change de place (tri par urgence) et la vue reste à scrollY 1232. |

Bilan : **7 à 9 gestes, plus la saisie, sans aucun retour visuel**. Une cible de 2 ou 3 gestes est réaliste.

### CRITIQUE

**C1. Une carte peut passer en négatif sans avertissement, et le total « USD disponible » devient faux.**
- Preuve : un paiement de 905,40 $ sur RedotPay (solde 85,50 $) est accepté. RedotPay passe à **−819,90 $** et l'en-tête affiche « USD disponible : **80,10 $** », alors que Bybit a réellement 900 $ (capture light-06).
- Correction, à la saisie : si le montant dépasse le solde de la carte, afficher « RedotPay n'a que 85,50 $. Meta n'a pas pu prélever 905,40 $ sur cette carte. Autre carte ? » et demander une confirmation en deux temps (le mécanisme `arm` existe déjà).
- Correction, dans l'en-tête : sommer seulement les soldes positifs et ajouter une pastille rouge « 1 carte négative ».

**C2. La consigne « Quelle carte a payé ? » n'est pas visible.**
- Preuve : le `formMsg` est rendu en haut de l'onglet, **à 799 px au-dessus** du champ qui a le focus (mesuré : top = −799). L'utilisateur voit un formulaire sans savoir quoi faire.
- Correction : afficher la consigne dans le formulaire du compte, juste au-dessus du menu « Carte ». Mieux : remplacer tout le parcours par une feuille du bas (option 1).

**C3. Aucune confirmation après l'enregistrement, et la carte du compte change de place.**
- Preuve : après « Ajouter », il n'y a aucun message. ecom 1 passe de la première à la dernière position des comptes suivis (capture light-05). L'utilisateur ne sait pas si c'est enregistré, ni quelle carte a été débitée.
- Correction :
  - afficher un toast de 5 s avec annulation : « ✓ 905,40 $ payé par RedotPay · ecom 1 soldé · RedotPay : 85,50 → 0,00 $ [Annuler] » ;
  - figer l'ordre de tri jusqu'au prochain changement d'onglet.

### MOYEN

**M1. Le libellé « Meta » apparaît sur les comptes TikTok.**
- Preuve : l'alerte « TikTok · TT Shop A » et la fiche du compte affichent « Meta a prélevé : enregistrer » et « Meta a prélevé ma carte » (captures 08 et 09).
- Correction : écrire `(a.tt?'TikTok':'Meta')+' a prélevé'`.

**M2. Le montant proposé n'est pas le bon dans la plupart des cas.**
- Le formulaire propose la dette exacte (886,85 $), alors que Meta débite le seuil au moment où il est atteint.
- Correction : proposer deux puces, « 900,00 $ (seuil) » et « 886,85 $ (dû calculé) ». La puce du seuil est présélectionnée quand la dette dépasse 90 % du seuil. Le champ reste éditable.

**M3. La carte doit être choisie à chaque fois.**
- Le menu repart sur « Payé avec quelle carte ? » à chaque paiement, alors qu'un compte Meta est presque toujours lié à la même carte.
- Correction : mémoriser la dernière carte utilisée par compte (ou une carte par défaut, option 8) et la présélectionner.

**M4. Les cartes USD poussent la liste des comptes hors de l'écran.**
- Les cartes ne sont pas enterrées : elles sont entre le total de la dette et les comptes.
- En revanche, avec 4 cartes, le premier compte à payer (ecom 1, 98 % du seuil) commence vers y≈890 px, sous la ligne de flottaison (light-02-full).
- Correction : afficher les cartes en **une bande compacte de 4 pastilles** (« Bybit 900 · Mom — · Redot 85 · Binance — ») qui se déplie au tap. Le formulaire complet d'une carte s'ouvre en feuille du bas.

**M5. Dans une carte ouverte, « Corriger le solde » passe avant « Recharge ».**
- Preuve : dark-07. Le geste le plus fréquent (recharger) est en deuxième position. Le geste rare et risqué (écraser le solde) est en premier, avec la valeur déjà remplie.
- Correction :
  - mettre « + Recharge » et « − Dépense » en premier, sous forme de deux gros boutons ;
  - mettre « Corriger le solde » dans un repli « Le solde ne correspond pas ? ».

**M6. Le bouton USD de l'en-tête est peu lisible.**
- « USD disponible : 985,50 $ (2/4) » : le « (2/4) » est obscur. La pilule n'a ni chevron ni couleur et ressemble à du texte en mode sombre.
- Correction : écrire « 💵 985,50 $ dispo · 2 cartes à saisir › ».
  - Les cartes non saisies s'affichent en orange.
  - Le total passe en rouge si les prélèvements prévus sur 7 jours dépassent le disponible (option 3).

**M7. Les mouvements de carte sont datés d'office à aujourd'hui.**
- Une recharge P2P d'hier ne peut pas être antidatée. Le solde de la carte reste juste, mais l'historique est faux.
- Correction : ajouter un champ « Date » (le même que dans les paiements).

**M8. Les alertes de paiement ne sont pas triées par urgence.**
- « Seuil atteint (116 %) » (TikTok) passe après « Proche (98 %) » (ecom 1).
- Correction : trier le groupe par ratio décroissant.

### MINEUR

- **m1.** Les dates sont au format ISO (« Depuis le 2026-12-10 »). Écrire « depuis le 10 déc. ».
- **m2.** Les boutons d'alerte ont un retour à la ligne disgracieux : « Meta a prélevé / : enregistrer ». Le bouton principal et « Voir le paiement » ont le même poids et la même couleur verte.
  - Correction : libellé « 💳 Prélevé ? » en bouton plein, « Détail » en lien.
- **m3.** « reste 13,15 / $ » : le symbole « $ » passe seul à la ligne. Ajouter `white-space:nowrap` sur les montants.
- **m4.** Un mouvement de carte supprimé ne peut pas être restauré. `cardOpsDeleted` est chargé mais jamais affiché, alors que les opérations de compte ont « Supprimées (n) ».
- **m5.** Vocabulaire :
  - « Trop-perçu (avance) » : remplacer par « Payé d'avance ».
  - « Dette estimée » : remplacer par « À payer à Meta/TikTok ».
  - « Solde dû au matin de cette date » : ajouter un exemple.
- **m6.** Darija : l'interface est entièrement en français, et seul l'assistant comprend la darija. Le champ « Client ou sponsor » ne gère pas les translittérations usuelles (3/ع, 7/ح). C'est acceptable, mais le raccourci de saisie rapide (option 10) gagnerait à les accepter.
- **m7.** Le texte d'aide sous « Meta a prélevé ma carte » est long, 3 lignes sur mobile. Une ligne suffit : « Pré-remplit avec le seuil, à corriger d'après le relevé ».

### Ce qui manque au quotidien

1. Le **« quand »** : rien ne dit « ecom 1 sera prélevé dans environ 1 jour ».
2. Le **« avec quoi »** : rien ne dit si la carte liée couvre ce prélèvement.
3. Un geste « j'ai déplacé de l'argent » entre cartes (Binance → Bybit), aujourd'hui saisi en deux mouvements.
4. La vision client : combien chaque client doit à l'agence, en dinars.

---

## 2. Options nouvelles, classées par valeur et par effort

Données disponibles pour toutes les options :
- la dépense par jour et par compte, lue par les connecteurs (Meta `amount_spent` avec `time_range`, TikTok `report_integrated_get`) ;
- la base de données de la page (billing, limits, ops, cards, cardops) ;
- les outils de Claude, en lecture seule.

Ni le solde ni les factures ne sont accessibles. Tout le reste ci-dessous est faisable.

| # | Option | Valeur | Effort | Faisable |
|---|---|---|---|---|
| 1 | Feuille « Prélevé ? » en 2 gestes | Très haute | M | Oui |
| 2 | Prévision : jours avant seuil, par compte | Très haute | S-M | Oui (dépense des 3 derniers jours) |
| 3 | Couverture des cartes et alerte de carte basse | Très haute | M | Oui (avec 2 et 8) |
| 4 | Bande compacte des cartes, en-tête plus clair | Haute | S | Oui |
| 5 | Transfert entre cartes | Haute | S | Oui |
| 6 | Taux USD/DZD saisi, totaux en DA | Haute | S | Oui (saisie manuelle : le taux du marché parallèle n'a pas d'API fiable) |
| 7 | Facturation client et marge | Haute | L | Partiel (dépense par client sur 90 j déjà calculée ; marge et encaissements à saisir) |
| 8 | Carte par défaut par compte | Moyenne-haute | S | Oui |
| 9 | « Brief du jour » local, sans tokens | Moyenne-haute | S | Oui (texte calculé localement, Claude seulement si on pose une question) |
| 10 | Saisie rapide en une ligne (français ou darija) | Moyenne | M | Oui (analyse locale par regex, 0 token) |
| 11 | Export CSV ou copie du relevé du mois | Moyenne | S | Oui (copie dans le presse-papiers, plus sûr qu'un téléchargement dans la sandbox iOS) |
| 12 | Rappels | Moyenne-basse | S en page, M hors page | Partiel (pas de notification push ; rappels dans les alertes à l'ouverture ; Google Calendar seulement via Claude hors de la page) |

### Maquettes texte

**1. Feuille « Prélevé ? »** (s'ouvre par-dessus, sans changer d'onglet)
```
ecom 1 · Meta a prélevé ?
Montant  [ 900,00 $ seuil ] [ 886,85 $ dû ] [ autre… ]
Carte    (●Bybit 900$) (Redot 85$ ⚠) (Mom —) (Binance —)
[ Enregistrer · Bybit 900 → 0 $ ]
```
Le geste 1 ouvre la feuille avec la carte habituelle et le seuil présélectionnés. Le geste 2 enregistre. Un toast permet d'annuler pendant 5 s.

**2. Prévision par compte** (dans la fiche du compte et dans l'alerte)
```
ecom 1   886 / 900 $  ▓▓▓▓▓▓▓▓▓░  98 %
Rythme 48 $/j → prélèvement ≈ aujourd'hui
la marque 120 / 250 $ → dans ~5 j (≈ 20 déc.)
```
Calcul : (seuil − dû) / moyenne de la dépense des 3 derniers jours. Afficher « rythme inconnu » quand la dépense est nulle.

**3. Couverture des cartes**
```
Prochains 7 jours : 1 150 $ de prélèvements prévus
Bybit 900 $ couvre ecom 1 (900) ✓
RedotPay 85 $ ne couvre pas la marque (250) ✗ → recharger 165 $
```
Ajoute une alerte « Carte basse » dans l'onglet Alertes et colore la pilule de l'en-tête.

**4. Bande des cartes et en-tête**
```
En-tête :  💵 985 $ dispo · 2 à saisir ›
Paiements: [Bybit 900] [Mom —] [Redot 85] [Binance —]   ⌄
```

**5. Transfert entre cartes**
```
Déplacer  [Binance ▾] → [Bybit ▾]  Montant [300]  Frais [1,5]
= Binance −301,50 · Bybit +300
```
Enregistré comme 2 mouvements de carte avec un `transferId` commun. Ils se suppriment ensemble.

**6. Taux USD/DZD**
```
Taux du jour : 1 $ = [ 248 ] DA  (saisi le 15 déc.)
Disponible : 985 $ ≈ 244 280 DA
```

**7. Facturation client**
```
Client      Dépense déc.  Commission 15%  Encaissé   Reste
MN Shop     420 $         63 $            300 $      183 $ ≈ 45 400 DA
[ + Encaissement ]  [ Copier le relevé WhatsApp ]
```

**8. Carte par défaut** (dans la fiche du compte)
```
Carte de ce compte : [ Bybit ▾ ]   (utilisée pour « Prélevé ? » et la prévision)
```

**9. Brief du jour** (en haut des alertes, sans appel à Claude)
```
Aujourd'hui : 1 prélèvement probable (ecom 1, ~900 $ sur Bybit),
3 sponsors à l'arrêt, 1 refus. Cartes : 985 $, OK pour 7 j.
```

**10. Saisie rapide**
```
[ ⌨ "ecom1 905 redot" ou "khlest 905 b redot l ecom 1" ]
→ Paiement 905,00 $ · ecom 1 · RedotPay   [Confirmer]
```

**11. Export**
```
[ Copier le relevé de décembre (CSV) ]
date;compte;type;montant;carte;note
```

**12. Rappels**
```
☐ Me rappeler de vérifier le relevé Bybit chaque lundi
(affiché dans Alertes à l'ouverture le lundi)
```

---

## 3. Top 3 à faire tout de suite

1. **Feuille « Prélevé ? » sécurisée** (option 1, avec 8, C1, C2, C3, M1, M2 et M3). C'est le parcours que l'utilisateur a demandé, et il est aujourd'hui lent et piégeux. Les correctifs :
   - carte habituelle et seuil présélectionnés ;
   - garde-fou sur solde insuffisant ;
   - total qui ne compte plus les soldes négatifs ;
   - toast de confirmation avec « Annuler » ;
   - libellé TikTok ou Meta selon le compte.

   On passe de 7 à 9 gestes à 2. Effort M.
2. **Prévision et couverture** (options 2 et 3). Elles répondent directement à « voir quand payer » et à « suivre mes cartes » :
   - « dans ~N jours » sur chaque compte ;
   - « les cartes couvrent les 7 prochains jours ? » dans l'en-tête et les alertes, avec le montant à recharger.

   Tout se calcule avec les données déjà lues. Effort M.
3. **Bande compacte des cartes et transfert** (options 4 et 5, avec M4, M5, M6 et M7). Les comptes à payer reviennent au-dessus de la ligne de flottaison et l'en-tête devient lisible. Cette option ajoute aussi :
   - « Recharge » en premier dans une carte ;
   - la date sur les mouvements ;
   - le transfert Binance → Bybit en un seul geste.

   Effort S à M.

Bonus sans effort pour les tokens : le **brief local** (option 9) répond aux questions les plus fréquentes sans appeler Claude.
