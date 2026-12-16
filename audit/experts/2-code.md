# Revue de code approfondie : sponsors/index.html (expert 2 : robustesse JS)

Version revue : commit 341aaaf (« Cartes USD »). Le fichier n'a pas été modifié.
Tous les tests de preuve se trouvent dans `/tmp/claude-0/s/558785758643/scratchpad/expert2/` :
- `mylib.js` : copie de lib.js avec choix du mock et de la page ;
- `mock2.js` : copie de mock.js avec 3 options en plus : `failColl` (écoute d'une collection en échec), `collDelay` (snapshot retardé par collection), `writeFailColl` (écriture refusée dans une seule collection) ;
- `artifact-fast.html` : copie de la page où seuls les délais de `loadAll` passent de 75/120/60 s à 3 s ;
- scripts `x1_cards.js` à `x9_opaudit.js`, journaux dans `logs/`.

## Résumé

| # | Gravité | Problème | Preuve |
|---|---|---|---|
| C1 | **Critique** | Une écoute `cards` ou `cardops` en échec ne laisse aucune trace. L'écran affiche « saisir les cartes », la saisie écrase le vrai solde sans confirmation et Claude répond « 0 USD » | x1 B1, x2 T4 |
| C2 | **Critique** | Si le journal (`audit`) est refusé après une écriture réussie, la page affiche « Non enregistré » et garde la saisie. L'utilisateur réessaie et crée un **doublon** (paiement ou recharge) | x1 B4, x9 |
| C3 | **Critique** | Deux appuis rapides sur « Ajouter » d'une carte créent **deux recharges** : rien n'empêche le second envoi | x1 B3 |
| M1 | Moyen | Les soldes de cartes s'affichent avant la lecture de `cards`. Pendant cette fenêtre, « Enregistrer le solde » écrase le solde existant sans confirmation | x1 B2 |
| M2 | Moyen | Un paiement d'un compte en EUR est déduit d'une carte USD comme s'il était en dollars tant que la liste TikTok n'est pas lue (et pour toujours si elle échoue sans cache) | x7 |
| M3 | Moyen | `lire_cartes` répond « total 0 USD » quand le registre est absent ou illisible. Ses « derniers mouvements » ne sont pas les derniers. Les paiements hors USD lui sont invisibles et `lire_operations` n'indique pas la carte | x2 |
| M4 | Moyen | `withTimeout` n'arrête pas le travail en cours : TikTok reste « non lu » alors que les 9 comptes sont lus, le détail heure par heure n'est pas lu pour les comptes tardifs et les lectures d'ecom 1 se chevauchent | x5 |
| M5 | Moyen | La confirmation de « Corriger le solde » vaut pour n'importe quelle valeur : on confirme 900, 50 est enregistré | x6 M3 |
| M6 | Moyen (process) | Les tests tC, tD et tN2 échouent depuis le commit 341aaaf (sélecteurs et carte devenue obligatoire). Aucun défaut du produit derrière ces échecs | ancien/nouveau artifact, `adapt/` |
| m1 | Mineur | Clés de brouillon par préfixe : enregistrer « Bybit » efface la saisie de « Bybit mom » | x1 B5 |
| m2 | Mineur | Sur un compte TikTok, les libellés disent « Meta a prélevé » et la note pré-remplie « Prélevé par Meta » | x6 M2 |
| m3 | Mineur | Après une écriture lente, le bouton « Ajouter » d'une opération redevient actif (`go.disabled` perdu au rendu suivant) | x1 B3 (op) |
| m4 | Mineur | `summary()` appelle `usdTotal()` deux fois et ne tient pas compte de `dbReady`. RULES ne cite pas les cartes | lecture du code |
| m5 | Mineur | Accessibilité et UX : « Supprimer » d'un mouvement de carte sans `aria-label` ; mouvement supprimé non restaurable ; le bouton de correction ne passe pas en « Confirmer » | lecture du code |
| m6 | Mineur | La cellule `derniers_mouvements` est coupée à 80 caractères par `clean()` : avec des montants à 4 chiffres, 5 mouvements ne tiennent pas | lecture du code |
| m7 | Mineur (existant) | Rendu coûteux avec 2000 ad sets qui dépensent : 150 à 270 ms par rendu sur PC, à chaque frappe et à chaque snapshot | x3 |

**Vérifié, sans défaut trouvé :**
- XSS : `el()` utilise `textContent` et il n'y a aucun `innerHTML`. Un nom ou une note `<img onerror>` n'exécute rien (x6 M1).
- Aucun id en double (`#usd`, `#cartes` et `card<id>` sont uniques, `allAccounts()` déduplique par id).
- Pas de fuite d'écouteurs : les `onSnapshot` sont posés une seule fois et les écouteurs DOM disparaissent avec les nœuds remplacés.
- Aucune exception dans `render` : `usdTotal()` et `allAccounts()` fonctionnent avant le chargement.
- Aucune erreur console dans les 17 tests existants ni dans les miens.
- localStorage : 24 Ko normalement, 118 Ko avec `big`, 735 Ko avec `big+bigAllSpent`. C'est sous le quota et l'échec d'écriture est géré.
- Un outil Claude qui lève une exception renvoie « Lecture impossible : … » (x8).
- La sortie d'un outil reste sous 12 000 caractères même avec `big` (lire_sponsors 80 lignes : 4 905 caractères).
- Avec `writeFail`, la saisie est conservée et le message s'affiche (x6 M5).
- Le select « Carte » caché pour « Frais » n'est pas exigé : la validation ne porte que sur `paiement`.

---

## Problèmes critiques

### C1. Échec de lecture des cartes passé sous silence, puis écrasement sans confirmation

**Lignes** 1749 et 1750 : `db.collection('cards').onSnapshot(…, ()=>{})` et `db.collection('cardops').onSnapshot(…, ()=>{})`.

**Preuve** (`x1_cards.js` B1, `failColl:['cards','cardops']`, avec Bybit à 1 500 $ en base) :
```
B1 header: USD disponible : saisir les cartes
B1 mentions erreur registre cartes ? false | Cartes USD|Saisissez le solde actuel de chaque carte.|Bybit|solde à saisir
B1 doc bybit après saisie: {"name":"Bybit","opening":10,"since":"2026-12-15",...}   ← 1 500 $ écrasés, sans confirmation
```
`x2_tools.js` T4 : `lire_cartes` renvoie `total 0 USD (0/4 avec solde)`. Claude dira donc qu'il n'y a pas d'argent sur les cartes.

**Risque :** une erreur réseau ou de permission fait disparaître le solde réel. Comme `c` est `undefined`, le formulaire n'a pas de confirmation et une saisie écrase l'historique. Si seul `cardops` échoue, les recharges disparaissent du calcul et le total affiché est faux, sans aucun signal.

**Correction :**
```js
// état
cardsReady:false, cardsError:''
// l.1749-1750
const failCards=k=>e=>{state.cardsError='Cartes non lues ('+k+') : '+String(e&&e.message||e).slice(0,120);render()};
const need2={cards:false,cardops:false},ready2=k=>{need2[k]=true;state.cardsReady=need2.cards&&need2.cardops};
db.collection('cards').onSnapshot(s=>{…;ready2('cards');render()},failCards('cards'));
db.collection('cardops').onSnapshot(s=>{…;ready2('cardops');render()},failCards('cardops'));
db.collection('audit').onSnapshot(…, e=>{state.auditError=String(e&&e.message||e);render()});
```
- `viewCards` : si `state.cardsError`, afficher `note(state.cardsError)` et **ne pas** construire les formulaires. Si `!state.cardsReady`, afficher `empty('Lecture des cartes…')`.
- En-tête (l.1661) : `const u=state.dbReady&&!state.dbFatal&&state.cardsReady&&!state.cardsError?usdTotal():null`.
- `lire_cartes` : voir M3.

### C2. « Non enregistré » alors que c'est enregistré, puis doublon au nouvel essai

**Lignes** 1135-1139 (`write`). Les appelants (1199, 1210, 1221, 1296, 1325, 1335, 1349, 1367) enchaînent `await set(...)` puis `await audit(...)` dans le même `try`. Si `audit` échoue, l'erreur est affichée comme un échec de l'écriture principale et `clearDrafts` n'est pas appelé.

**Preuve** (`x9_opaudit.js`, `writeFailColl:['audit']`, paiement ecom 1 de 886,85 $ avec Bybit) :
```
message : Non enregistré : write refused audit | dette : … 0,00 $          ← le paiement EST compté
après 2e essai : paiements en base 2 | USD : USD disponible : -773,70 $    ← doublon, carte débitée deux fois
```
Même chose pour une recharge de carte (`x1` B4 : `recharges 70 en base: 1`, puis 2 après le nouvel essai).

**Risque :** la dette et le solde des cartes deviennent faux et l'utilisateur est poussé à causer le doublon lui-même.

**Correction :**
1. Le journal ne doit pas bloquer. Sortir `audit` du chemin critique :
```js
const audit=(...a)=>state.db.collection('audit').doc(…).set({…}).catch(e=>{state.auditWarn='Journal non mis à jour : '+String(e&&e.message||e).slice(0,80)});
```
2. Rendre l'écriture idempotente (voir aussi C3). L'id du document est tiré au premier rendu du formulaire et gardé dans les brouillons, ce qui transforme un nouvel essai en réécriture du même document :
```js
const docId=dk=>state.drafts[dk+'|id']||(state.drafts[dk+'|id']=uid());
// l.1325
write(async()=>{await state.db.collection('ops').doc(docId(dk)).set(rec);await audit(…);clearDrafts(dk)});
// l.1210 : même chose avec collection('cardops').doc(docId(dk))
```

### C3. Double appui sur « Ajouter » (carte) : deux recharges

**Lignes** 1207-1210 : le formulaire de mouvement de carte n'a ni `disabled` ni verrou.

**Preuve** (`x1` B3, `writeDelay:800`, deux clics sur « Ajouter » après la saisie de 50) :
```
B3 recharges de 50 créées: 2 | header USD disponible : 2 100,00 $ (2/4)
```
**Risque :** solde surévalué. Il est fréquent sur téléphone (appui qui « ne réagit pas »).

**Correction :** l'id idempotent de C2 suffit, car les deux envois écrivent le même document. On peut ajouter un verrou qui survit aux rendus :
```js
const busy=new Set();
async function write(fn,key){ if(key&&busy.has(key))return; key&&busy.add(key); formMsg='';
  try{await fn()}catch(e){formMsg='Non enregistré : '+…}finally{key&&busy.delete(key);render()} }
// à la construction : bouton.disabled=busy.has(dk)
```
Cela corrige aussi m3 : `go.disabled=true` (l.1323) est perdu dès qu'un snapshot reconstruit l'écran. Dans x1 B3 (op), un 2e clic après 800 ms crée un 2e paiement, car les brouillons ne sont effacés qu'après `audit`.

---

## Problèmes moyens

### M1. Soldes de cartes affichés avant leur lecture (fenêtre de démarrage)

`dbReady` ne dépend que de `billing` et `ops` (l.1741-1742). L'en-tête et `viewCards` s'affichent donc avant l'arrivée du snapshot `cards`.

**Preuve** (`x1` B2, `collDelay:{cards:4000}`) :
```
B2 header à t+0,8 s: USD disponible : saisir les cartes
B2 bouton: Enregistrer le solde            ← au lieu de « Corriger le solde »
B2 doc bybit (avant arrivée du snapshot): {"opening":10,...}   ← 1 500 $ écrasés sans confirmation
```
**Correction :** le drapeau `cardsReady` de C1.

### M2. Devise inconnue traitée comme USD

**Ligne** 1122 : `curOfAcc=acc=>{const a=allAccounts().find(...);return a?a.cur:'USD'}`. Un compte TikTok en EUR est absent de `allAccounts()` tant que `state.tt` est vide (premier chargement, TikTok en échec sans cache, page sans connecteurs). Son paiement est alors soustrait en dollars.

**Preuve** (`x7_cur.js`, paiement de 300 sur 7002 (EUR) avec Bybit à 1 000) :
```
avant lecture TikTok : USD disponible : 700,00 $ (1/4)
après lecture TikTok : USD disponible : 1 000,00 $ (1/4)
```
**Correction :** enregistrer la devise dans l'opération et ne jamais la deviner :
```js
// l.1324
const rec={…,...(type.value==='paiement'?{card:card.value,cur:a.cur}:{})};
// l.1122-1125
const curOfOp=o=>o.cur||(allAccounts().find(x=>x.id===o.account)||{}).cur||null;
const usd=pays.filter(o=>curOfOp(o)==='USD'),other=pays.filter(o=>curOfOp(o)!=='USD');
```
`other` contient alors aussi les devises inconnues, qui sont signalées au lieu d'être déduites. Bonus : un seul `allAccounts()` par calcul (Map id→cur) au lieu d'un par paiement.

### M3. L'outil Claude `lire_cartes` dit faux ou trop peu

Preuves (`x2_tools.js`) :
- T2 (`noDb`) et T3 (`dbFail`) : `#cartes USD · total 0 USD (0/4 avec solde)`. Pour le même registre, `lire_paiements` répond correctement « Registre des paiements non lu ».
- T1 : `derniers_mouvements = 2026-12-13 18; 2026-12-14 19; 2026-12-10 20; 2026-12-11 21; 2026-12-15 -5`. La sélection `slice(-5)` porte sur `moves` (ordre du snapshot, donc des uuid aléatoires) suivis de `pays`. Le résultat n'est pas chronologique et des mouvements récents manquent.
- T1 : le paiement de 9 sur un compte en EUR fait avec Bybit n'apparaît nulle part. Claude ne peut pas dire qu'il n'est pas déduit.
- `lire_operations` n'a pas de colonne carte. À « Avec quelle carte ai-je payé ecom 1 ? », Claude ne peut pas répondre.
- m6 : la cellule de mouvements dépasse vite les 80 caractères de `clean()`.

**Correction (l.1517-1519) :**
```js
execute:()=>{
  if(!state.db||!state.dbReady||state.dbFatal)return 'Registre non lu : soldes des cartes inconnus.';
  if(state.cardsError||!state.cardsReady)return 'Cartes non lues : '+(state.cardsError||'lecture en cours');
  const u=usdTotal(),mv=[];
  const rows=CARDS.map(([id,n])=>{const b=cardBalance(id);if(b){
      b.moves.forEach(o=>mv.push([n,o.date,o.createdAt,o.amount>0?'recharge':'depense',o.amount,o.note]));
      b.pays.forEach(o=>mv.push([n,o.date,o.createdAt,'paiement pub',-o.amount,(allAccounts().find(a=>a.id===o.account)||{}).name]))}
    return [n,b?b.bal:'',b?state.cards[id].since:'',b?b.other.length:''];});
  mv.sort((x,y)=>y[1].localeCompare(x[1])||(y[2]||0)-(x[2]||0));
  return [tab('cartes USD · total '+u.total+' USD ('+u.set+'/'+u.n+' avec solde)',['carte','solde_usd','depuis','paiements_hors_usd_non_deduits'],rows),
          tab('derniers mouvements',['carte','date','type','montant_usd','note'],mv.slice(0,15).map(r=>[r[0],r[1],r[3],r[4],r[5]]))].join('\n')}
```
Autres corrections :
- `lire_operations` : colonnes `[…,'carte']` avec `o.card?cardName(o.card):''`.
- `summary()` l.1468 : `const u=state.dbReady&&!state.dbFatal&&state.cardsReady?usdTotal():null; … (u?(u.set?u.total:'non saisi'):'non lu')`.
- RULES l.1522 : ajouter « cartes USD » à la liste des outils.

### M4. `withTimeout` : le travail abandonné continue et laisse un état incohérent

**Lignes** 246 et 1691-1694. `Promise.race` rejette mais `loadAccount`, `loadTikTokAll` et `loadRest` continuent à appeler MCP et à modifier `state`.

**Preuves** (`x5_timeout.js` sur `artifact-fast.html`, délais à 3 s) :
- TikTok (`ttSlow 7002`) :
  ```
  TO1 6 s après la fin : maj … · 9/9 comptes lus | notes TikTok non lu. TikTok : Délai dépassé (3 s)
  TO1 appels TikTok tardifs: smart_plus_adgroup_get:7003, … :7004 …   (après la fin de loadAll)
  ```
  L'écran dit à la fois « TikTok non lu » et « 9/9 comptes lus ». Les comptes 7002, 7003 et 7004, arrivés après la fin du délai, ne reçoivent jamais le détail heure par heure (aucun 6e `report_integrated_get`). Comme ni `a.hours` ni `a.hoursError` n'est renseigné, l'alerte « Arrêt de la dépense » n'est pas évaluée **et le chip « Arrêts du jour non tous vérifiés » n'apparaît pas**.
- Meta (`slow ecom 1`) : `ecom 1 : non lu. Délai dépassé`. Les appels ont pourtant continué : 5 avant « Actualiser », 10 après, avec deux lectures d'ecom 1 en parallèle. C'est exactement ce que le commentaire l.342 voulait éviter (« en parallèle, ecom 1 saturait la lecture »). Le résultat qui arrive en retard est jeté.

**Risque :** pour ecom 1 (environ 2 000 ad sets), 75 s pour 5 requêtes paginées de 45 s chacune est réaliste. Le compte passe « non lu » alors que la lecture aboutit. Chaque nouvelle actualisation empile une lecture de plus.

**Correction :** remplacer la course par un délai coopératif.
```js
// loadAll
const gen=state.gen=(state.gen||0)+1, deadline=Date.now()+75000;
// call() : avant chaque tentative
if(state.gen!==gen) throw Object.assign(new Error('annulé'),{cancelled:true});
// entities() : if(Date.now()>deadline){truncated=true;break}  → données partielles marquées « incomplet » au lieu de « non lu »
```
Pour TikTok, mettre le délai **par compte** dans la boucle (l.518 : `withTimeout(loadTikTok(acc,force),60000)`) et supprimer le délai global de 120 s. La boucle ne peut alors plus déborder après `loadAll`, et la seconde passe (heures) voit tous les comptes. En attendant, il faut au moins marquer `a.hoursError='détail heure par heure non lu'` pour tout compte `ok` sans `hours`.

### M5. « Corriger le solde » : la confirmation porte sur une autre valeur

**Ligne** 1197 : `armed('cb'+id)` ne retient pas la valeur confirmée.

**Preuve** (`x6` M3) : 1er appui avec 900, message « remplacer par 900,00 $ » ; 2e appui avec 50 → `opening: 50` enregistré. Le libellé reste « Corriger le solde » : rien ne montre qu'une confirmation est en attente.

**Correction :**
```js
const ak='cb'+id+'='+Math.round(x*100);
if(c&&!armed(ak)&&Math.abs(x-b.bal)>=0.005){arm(ak);formMsg=…;return render()}
// libellé : state.armed&&state.armed.k.startsWith('cb'+id+'=')?'Confirmer : remplacer le solde':'Corriger le solde' (classe 'pri')
```

### M6. Régression des tests existants (harnais, pas produit)

Résultat de la relance de tA…tL et tN1…tN4 sur l'artifact actuel :
- OK : tA, tB, tE2, tF, tG, tI, tJ, tK, tL, tN1, tN3, tN4.
- Échecs connus et inchangés : tE et tH. Leur sortie est identique sur l'artifact du commit précédent 815a6f6.
- **Nouveaux échecs : tC, tD et tN2.** Les trois passent sur l'artifact 815a6f6 et échouent sur 341aaaf :
  - tC et tD : `details.box` `.first()` vise maintenant la carte « Bybit » (la section Cartes est insérée avant les comptes). De plus, `form.locator('select')` trouve 2 selects (Type et Carte), ce qui viole le mode strict.
  - tN2 (partie D) : le paiement est ajouté sans carte. Il est donc refusé (« Choisissez la carte… »), et `.ops button` n'existe pas.
- J'ai adapté des copies dans `…/expert2/adapt/` : `nth(4)`, `select.first()`, choix de « bybit ». Les trois passent, et leur sortie ne diffère de celle d'avant que par la section Cartes et l'outil `lire_cartes` en plus. Il n'y a donc **pas de régression fonctionnelle**, mais les tests du dépôt sont à mettre à jour avec des sélecteurs par nom de compte, comme `tN4` (`has: summary .card-h hasText`).

---

## Problèmes mineurs

- **m1. Préfixes de brouillon** (l.1133, 1192, 1203). `clearDrafts('cbbybit')` efface aussi `cbbybit_momv`. Preuve `x1` B5 : la saisie « 33 » de Bybit mom devient `""` après un ajout sur Bybit. Le même risque existe en théorie pour `'op'+id` si un id de compte est préfixe d'un autre. **Correction :** séparateur dans les clés, `dk='cb|'+id+'|'` (et `'cm|'`, `'op|'`, `'th|'`, `'bl|'`).
- **m2. Libellés Meta sur TikTok** (l.929, 1310, 1111). Preuve `x6` M2 : l'alerte « TikTok · TT Shop A » propose « Meta a prélevé : enregistrer » et la note vaut « Prélevé par Meta ». **Correction :** `const plat=isTT(id)?'TikTok':'Meta'` dans les trois endroits.
- **m3.** Voir C3 : `go.disabled` est perdu au rendu suivant.
- **m4.** `summary()` l.1468 calcule `usdTotal()` deux fois, sans exception. Correction en M3.
- **m5. Accessibilité et cohérence :**
  - Le bouton « Supprimer » d'un mouvement de carte (l.1219) n'a pas d'`aria-label`, contrairement aux opérations (l.1332). À ajouter : `del.setAttribute('aria-label',(armed(dkey)?'Confirmer la suppression : ':'Supprimer ')+t+' de '+money(Math.abs(v),'USD')+' du '+o.date)`.
  - `state.cardOpsDeleted` est rempli mais jamais affiché : aucune restauration possible, alors que les opérations en ont une.
  - Le journal `carte:<id>` est écrit mais jamais montré.
- **m6.** Troncature de la cellule `derniers_mouvements` : corrigée par la table séparée de M3.
- **m7. Brouillons et filtre :**
  - Une fois que l'utilisateur a tapé dans « Solde actuel », la valeur tapée remplace le solde calculé jusqu'à l'enregistrement. Elle peut devenir périmée.
  - `charged()` remet le filtre de compte à « Tous » et écrase sans prévenir un montant ou une note déjà saisis (`x6` M4 : filtre `""`).
- **m8. Performance (existant).** Mesures `x3_perf.js` : 5 à 10 ms par rendu normalement ; 150 à 270 ms avec `big+bigAllSpent`, et chargement de 5,5 s. `renderInner` appelle `model()` à chaque rendu, même sur l'onglet Paiements où il ne sert qu'au badge, à chaque frappe dans « Client » et à chaque snapshot. Sur téléphone, il faut compter environ ×3 à ×5. Le coût ajouté par les cartes est négligeable : 4,5 à 5,5 ms avec 2 000 opérations (`x4_cardcost.js`).
- **m9. Sémantique de `after()`.** Un paiement daté du jour même de la correction mais saisi après elle est déduit, même si Meta l'avait prélevé avant que l'utilisateur tape le solde. Il est alors compté deux fois. Il suffit de le documenter dans l'aide du formulaire : « saisissez le solde **après** avoir enregistré les prélèvements du jour ».

---

## Améliorations techniques à forte valeur (proposées)

1. **Écritures idempotentes et journal non bloquant.** Id de document tiré à l'ouverture du formulaire, verrou `busy` par formulaire, `audit` en `.catch` avec un avertissement discret. Cela supprime C2, C3 et m3 d'un coup, et tout doublon dû au réseau mobile.
2. **États de lecture par collection.** Un seul objet `state.coll={billing,ops,limits,resolved,cards,cardops,audit}` avec `{ready,error}` pour chacun. Chaque vue et chaque outil Claude teste ce dont il dépend. La page ne présente plus jamais « vide » quand la réalité est « non lu » (C1, M1, M3).
3. **Annulation coopérative de `loadAll`.** Numéro de génération et date limite transmis à `call()` et `entities()`, délai par compte TikTok, données partielles marquées « incomplet ». Cela supprime M4, les lectures en double d'ecom 1 et les états contradictoires.
4. **Mémoïsation de `model()`.** Compteur `state.ver` incrémenté à chaque modification de `data`, `ops`, `billing`, `limits`, `resolved`, `tt` ou `accounts`, et clé `ver + minute courante`. Avec 2 000 ad sets, le rendu passe de quelques centaines de ms à quelques ms pour les frappes et les snapshots sans rapport.
5. **Détection automatique des prélèvements (la demande « l'artifact ne détecte pas que le compte a pris de l'argent »).** Interroger `ads_account_get_activity_logs` (catégorie facturation, par exemple les événements de prélèvement « billing charge »), ou le champ `balance` du compte via `ads_get_ad_entities level:'ad_account'` après vérification avec `ads_get_field_context`. Pour chaque prélèvement non encore saisi, proposer « Prélèvement de X $ le JJ/MM : quelle carte ? ». Il faut l'autorisation de l'outil dans le manifeste. En repli, garder le bouton manuel actuel.

Options UX en plus :
- Replier la section Cartes en un seul `details` (« Cartes USD · 1 749,99 $ »), ou la placer après les comptes : aujourd'hui elle repousse les comptes de 4 blocs sur mobile.
- Dans le formulaire de paiement, afficher le solde de la carte choisie et prévenir si le paiement le rend négatif.
- Proposer la carte « Autre moyen » pour les frais payés par carte.
