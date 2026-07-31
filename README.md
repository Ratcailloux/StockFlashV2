# StockFlash

Application de gestion rapide de la chambre froide / des commandes petit-déjeuner :

- **Stock (Chambre froide)** : pour chaque produit, deux cases côte à côte — **Qté souhaitée** (combien de personnes en veulent) et **Qté actuelle** (ce qu'il reste en chambre froide). Produits regroupés par catégorie (BOULANG., CHAUD, FROID, SEC...), dans le même ordre que la feuille "EXEMPLE" du fichier Excel fourni.
- **Commande** : liste de commande calculée automatiquement (qté souhaitée − qté actuelle). Les produits à commander ressortent avec un **contour néon vert animé qui tourne** ; les produits déjà suffisants en stock restent affichés discrètement (grisés), toujours dans le même ordre. Un bouton permet de partager la liste (WhatsApp, SMS, mail...).
- **Produits** : toujours disponible pour ajouter, renommer ou supprimer un produit (nom, catégorie, sous-catégorie) si la carte évolue.
- **Historique** : retrouvez les jours précédents (nombre de produits saisis, nombre à commander).

Le catalogue de départ (52 produits) reprend exactement les noms et l'ordre de l'onglet "EXEMPLE" du fichier `PDJ_W26_MASTER_CF_TEMPLATE`. Toutes les données sont stockées **localement sur votre téléphone** (aucun compte, aucun serveur).

L'app comporte deux onglets en bas : **Commande** (les 4 écrans ci-dessus, accessibles en swipant à gauche/droite) et **Chalet présent** (gestion de l'occupation des chalets, détaillée ci-dessous). Chaque onglet garde son propre groupe d'écrans swipables.

### Chalet présent

Cet onglet affiche, pour une date donnée (flèches ‹ › ou appui sur la date pour ouvrir un calendrier), l'état des 72 chalets :

- **Contour rouge animé** : le chalet est en **départ** ce jour-là.
- **Contour bleu animé** : le chalet est en **arrivée** ce jour-là.
- **Fond vert discret** : le chalet est simplement occupé (ni arrivée ni départ ce jour-là).
- **Grisé** : chalet libre.

Un chalet qui tourne le même jour (un départ suivi d'une arrivée) apparaît sur **deux lignes** distinctes.

En haut de l'écran, le badge **"X chalets présents ce soir"** compte tous les chalets occupés la nuit du jour affiché vers le lendemain — un chalet qui part ce jour-là ne compte pas, un chalet qui arrive ce jour-là compte.

**Importer le planning** (bouton "+" qui tourne, en haut à droite) : sélectionnez un fichier Excel de planning. Deux formats sont reconnus automatiquement :

1. **Le format réel "AFFECTATION CHALETS"** (celui du gestionnaire) : une feuille avec les colonnes N° / TYPE / PROPRIETAIRE puis une colonne par jour, où chaque séjour est une cellule fusionnée contenant le nom de famille. L'app lit directement ce fichier tel quel, sans rien reformater.
2. **Un format "colonnes" plus simple**, si vous préférez : une colonne "N° Chalet" (ou "N°"), une colonne "Famille" (ou "Nom"/"Client"), une colonne "Arrivée" et une colonne "Départ" — l'ordre des colonnes et les majuscules n'ont pas d'importance. Un modèle vierge est fourni : `Modele_Planning_Chalets.xlsx`.

Chaque import remplace/complète les séjours en gardant les effectifs déjà saisis pour les séjours déjà connus (même chalet + mêmes dates).

> Le PDF ne peut pas être importé directement : sa mise en page (grille colorée sur plusieurs pages) est trop irrégulière pour être lue de façon fiable par l'app. Seule la liste statique des 72 chalets (numéro/type/propriétaire) a pu en être extraite une fois, elle est déjà intégrée à l'app. En revanche, le fichier Excel "AFFECTATION CHALETS" (format 1 ci-dessus) est lu directement — aucune conversion nécessaire.

**Importer les fiches clients** (bouton "+" qui tourne, en haut à gauche) : sélectionnez le fichier `.zip` contenant les fiches clients Excel individuelles (une par famille). L'app ouvre chaque fichier, lit le nom de famille et le numéro de chalet, ainsi que les âges des occupants (ligne 7, colonnes B à H), et calcule automatiquement la composition au format `1a-2e-1bb` (adultes-enfants-bébés ; bébé = moins de 2 ans, enfant = 2 à 17 ans, adulte = 18 ans et plus). Le rapprochement avec le planning se fait par nom de famille.

Si une fiche ne peut pas être associée à un séjour du planning, ou si l'âge d'un occupant n'a pas pu être compris, un bandeau rouge **"⚠ fiche(s) non rapprochée(s)"** apparaît en haut de l'écran — appuyez dessus pour associer manuellement la fiche au bon chalet ou l'ignorer.

**Modifier un chalet** : appuyez n'importe où sur un chalet occupé pour ouvrir une fenêtre permettant de corriger les dates de séjour (jj/mm/aaaa) ou le nombre d'adultes/enfants/bébés.

> Ce projet est calé sur **Expo SDK 54**, pour être compatible avec l'app Expo Go (vérifiez dans Expo Go → Profil que votre version correspond bien au SDK 54 ; sinon mettez à jour l'app Expo Go depuis l'App Store).

## Vérifier que tout fonctionne avant de tester

Le projet contient une suite de tests automatisés qui monte réellement l'app (navigation, écrans, calcul de commande) et simule des appuis/saisies comme un vrai utilisateur. Avant de lancer Expo Go ou de pousser sur GitHub, c'est une bonne habitude de lancer :

```bash
npm install
npm test
```

Si tout est vert, l'app est fonctionnellement correcte. Le workflow GitHub Actions relance aussi ces tests automatiquement avant de compiler, pour éviter de signer une version cassée avec iOSGods.

---

## 1. Tester tout de suite avec Expo Go (aucune compilation)

C'est la façon la plus rapide de voir l'app tourner sur votre iPhone, sans rien compiler ni signer.

1. Sur votre iPhone, installez l'app **Expo Go** depuis l'App Store.
2. Sur un ordinateur (le vôtre, ou un Codespace GitHub), récupérez ce projet :
   ```
   git clone <URL_DE_VOTRE_REPO>
   cd StockFlash
   npm install
   npx expo start --tunnel
   ```
   L'option `--tunnel` permet à votre iPhone de se connecter même s'il n'est pas sur le même Wi-Fi que l'ordinateur.
3. Un QR code apparaît dans le terminal. Scannez-le avec l'appareil photo de l'iPhone : Expo Go s'ouvre automatiquement avec l'app.
4. Toute modification du code est visible quasi instantanément (pas besoin de recompiler).

> Astuce : si vous n'avez pas d'ordinateur sous la main, vous pouvez aussi ouvrir ce projet dans un **GitHub Codespace** (bouton "Code" → "Codespaces" → "Create codespace on main" sur votre repo GitHub) et lancer les mêmes commandes depuis le terminal du Codespace.

---

## 2. Créer votre dépôt GitHub

Depuis le dossier du projet (celui que vous avez dézippé) :

```bash
cd StockFlash
git init
git add .
git commit -m "Première version de StockFlash"
```

Puis sur [github.com](https://github.com), créez un nouveau dépôt **vide** (sans README) nommé par exemple `stockflash`, et suivez les instructions "…or push an existing repository from the command line", typiquement :

```bash
git remote add origin https://github.com/<votre-utilisateur>/stockflash.git
git branch -M main
git push -u origin main
```

Le workflow GitHub Actions (`.github/workflows/build-ios.yml`) se déclenche automatiquement à chaque `push` sur `main`, et peut aussi être relancé manuellement depuis l'onglet **Actions** de votre dépôt GitHub (bouton "Run workflow").

---

## 3. Compiler l'app via GitHub Actions

Une fois poussé sur GitHub :

1. Allez dans l'onglet **Actions** de votre dépôt.
2. Le workflow **"Build iOS (unsigned IPA)"** se lance automatiquement (ou cliquez sur "Run workflow" pour le lancer manuellement).
3. Il compile l'app sur une machine macOS fournie par GitHub, sans signature (c'est normal — la signature se fera à l'étape suivante avec iOSGods).
4. Une fois terminé (~5-10 min), ouvrez le run terminé, descendez jusqu'à la section **Artifacts**, et téléchargez `StockFlash-unsigned-ipa` (un fichier `.zip` contenant `StockFlash-unsigned.ipa`).

---

## 4. Signer l'IPA avec iOSGods et l'installer sur votre iPhone

1. Décompressez le zip téléchargé pour récupérer `StockFlash-unsigned.ipa`.
2. Allez sur iOSGods, utilisez leur outil de signature ("Sign my app" / re-sign), et importez ce fichier `.ipa`.
3. Une fois signé, suivez leur procédure habituelle pour l'installer sur votre iPhone (généralement via leur app d'installation ou un profil de provisioning).
4. Ouvrez l'app **StockFlash** sur votre écran d'accueil : vos données restent stockées sur votre téléphone d'un jour sur l'autre.

> Remarque : les certificats de resign tiers (type iOSGods) expirent périodiquement selon leur propre fonctionnement — si l'app cesse de s'ouvrir après un moment, il suffit de re-signer le même `.ipa` (pas besoin de recompiler, sauf si vous avez modifié le code).

---

## Personnaliser vos produits et vos ratios

Dans l'onglet **Produits** :
- Ajoutez vos produits réels (nom, unité, quantité nécessaire par personne).
- Le ratio "par personne" est ce qui permet à l'onglet **Commande** de calculer automatiquement vos besoins à partir du nombre de couverts attendus. Ajustez ces ratios au fil du temps selon votre expérience réelle.

## Structure du projet

```
App.js                          Point d'entrée, 2 onglets (Commande / Chalet présent)
src/context/StoreContext.js     Données (produits, saisies du jour) + calcul de commande + stockage local
src/screens/InventoryScreen.js  Écran "Stock" (saisie du matin)
src/screens/OrderScreen.js      Écran "Commande" (calcul + partage)
src/screens/ProductsScreen.js   Écran "Produits" (gestion de la liste)
src/screens/HistoryScreen.js    Écran "Historique"
src/context/ChaletContext.js    Données des séjours (arrivées/départs/effectifs) + stockage local
src/screens/ChaletPresentScreen.js  Écran "Chalet présent" (import planning/fiches, édition)
src/data/chaletCatalog.js       Liste statique des 72 chalets (numéro/type/propriétaire)
src/utils/chaletImport.js       Lecture des fichiers Excel/zip (planning + fiches clients)
src/utils/chaletParsing.js      Normalisation des noms de famille et des âges
src/utils/chaletStatus.js       Calcul des chalets présents/en arrivée/en départ par date
Modele_Planning_Chalets.xlsx    Modèle de fichier Excel pour le planning des chalets
.github/workflows/build-ios.yml Workflow de compilation iOS
```
