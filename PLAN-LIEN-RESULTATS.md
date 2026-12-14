# Plan — Lien « Résultats de votre sponsor » (0 DA de frais)

*Préparé le 14/12/2026. Rien n'est encore codé : ce document sert à valider les choix.*

## L'idée

Depuis le CRM, vous créez un lien et l'envoyez au client (WhatsApp).

- Le lien **ne marche que si le client a un sponsor actif**. Après la date de fin + 3 jours, il affiche « Campagne terminée ».
- Le client voit, pour chaque sponsor : **résultats**, **coût par résultat**, **impressions (vues)**, **date de fin** (+ jours restants).
- Bouton **« Actualiser »** : **3 fois par jour maximum**. Ensuite le bouton est grisé jusqu'au lendemain (heure d'Alger).

## Comment ça marche (architecture retenue)

```
CRM (vous)  ──crée le lien──▶  Firestore CRM : clientSharesPrivate (admin seulement)
                                     │
                                     ▼
Client ──ouvre le lien──▶  Page « resultats.html »  ──▶  Google Apps Script (gratuit)
                                                          ├─ vérifie le lien + sponsor actif
                                                          ├─ compteur 3/jour
                                                          ├─ lit Meta /insights (token Meta caché)
                                                          └─ renvoie seulement les chiffres
```

Points clés :

1. **Google Apps Script** fait le travail « serveur ». Il est gratuit, comme le script Emails Meta qui tourne déjà toutes les 15 minutes.
   - Le token Meta reste caché dans le script. Il n'est jamais dans la page du client.
2. **Le client ne lit jamais votre base Firestore.** Il parle seulement à Apps Script.
   - Votre quota gratuit de 50 000 lectures par jour ne peut donc pas être vidé par un client ou un robot.
   - Pas besoin d'un 2ᵉ projet Firebase.
3. **Lien secret** : 32 caractères aléatoires, impossible à deviner.
   - Seule son empreinte (SHA-256) est enregistrée.
   - Vous pouvez **désactiver** un lien à tout moment depuis le CRM.
4. **Page client** : hébergée à part, sans vos données CRM, sans pixel ni statistiques, et non indexée par Google.
   - Elle n'affiche aucun téléphone ni montant payé.

## Coût : 0 DA

Pour 50 clients actifs, par jour (estimation) :

| Ressource | Utilisation | Limite gratuite |
|---|---|---|
| Appels Meta (Apps Script) | ~350 | 20 000 |
| Lectures Firestore | ~500 | 50 000 |
| Écritures Firestore | ~350 | 20 000 |
| Hébergement page | GitHub Pages | gratuit |

Pas de changement de plan Firebase (reste Spark), pas de serveur payant, pas de Cloudflare.

## Ce qui doit être ajouté dans le CRM

1. **Relier le sponsor à sa campagne Meta.** Aujourd'hui, aucune vente n'est reliée à une campagne Meta (on ne peut que deviner par le nom).
   - À la vente ou dans le client : un sélecteur « Campagne Meta » qui reprend la liste de *Meta live*.
   - Il enregistre `metaCampaignIds` sur la transaction ou le sponsor ouvert.
2. **Bouton « Lien résultats »** dans la fiche client :
   - créer, copier ou envoyer sur WhatsApp ;
   - désactiver le lien ;
   - voir combien d'actualisations ont été faites aujourd'hui.
3. **TikTok** : pas d'accès API automatique pour l'instant. Vous tapez les chiffres à la main dans le CRM, et ils s'affichent pareil.
4. **Corriger la durée** : certaines ventes ont une durée en texte (« 30 jours », « 7j »). Elles ne sont pas reconnues comme actives, il faut les lire correctement.
   - Fin = date de début + durée, comme sur la facture.

## Ce que VOUS devrez faire (une seule fois, gratuit)

1. **Token Meta permanent.** Dans Meta Business : *Paramètres → Utilisateurs système → Ajouter*.
   - Donner l'accès aux comptes pub, autorisation **ads_read** seulement.
   - Générer le token sans expiration. *(Le token actuel du CRM expire et reste dans votre navigateur.)*
2. **Coller le script Apps Script** que je fournirai, puis le **déployer en application Web** (accès : « Tout le monde »).
   - Coller le token dans ses *Propriétés du script*, pas dans le code.
   - Je vous guiderai étape par étape, comme pour les règles Firestore.
3. **Publier les nouvelles règles Firestore**, comme la dernière fois.

## Étapes de réalisation

| Phase | Contenu | Tests |
|---|---|---|
| 1 | `share-core.js` : création de lien, calcul date de fin, sponsor actif, compteur 3/jour (heure d'Alger), coût par résultat | tests `tests/crm` |
| 2 | CRM : sélecteur campagne Meta + bouton « Lien résultats » + règles Firestore | tests + vérification |
| 3 | Page client `resultats.html` (mobile, français/arabe possible) | test navigateur |
| 4 | Apps Script `tools/client-results` + déclencheur toutes les 6 h (expire les liens, vérifie que le token Meta marche encore) | tests comme Code.gs |

Chaque phase est publiée seulement quand tous ses tests passent.

## À décider avant de commencer

1. **Coût par résultat affiché au client :**
   - **(conseillé)** **en DA** = prix payé par le client ÷ résultats. Le client ne voit pas votre dépense réelle en $, donc votre marge reste secrète.
   - **ou en $** = le vrai coût Meta. Il révèle combien vous dépensez réellement.
2. **Langue de la page :** français seul, ou français + arabe ?
3. **Nom affiché :** votre nom d'agence sur la page (lequel ?) + prénom du client ?
4. **Sponsors ouverts (sans date de fin) :** afficher « En cours » sans date de fin, ou les exclure du lien ?

## Risques déjà présents dans le CRM (hors de ce projet, à savoir)

L'audit a relevé que vos collections Firestore actuelles (clients, transactions, paiements…) sont **lisibles et modifiables par n'importe qui** qui connaît la clé web publique.
- Les empreintes de mot de passe clients sont lisibles.
- L'espace client écrit dans une collection `requests` absente des règles : ses commandes sont donc refusées.

Ce n'est pas causé par ce projet, mais c'est à corriger un jour. Je peux préparer un plan séparé.
