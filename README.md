# ShopLite — TP React & Redux Toolkit

Boutique en ligne simple d’une coopérative d’artisans réalisée avec React, React Router, Redux Toolkit et `json-server`.

## Installation et lancement

Dans le dossier `shoplite/` :

```bash
npm install
npm run api   # Terminal 1 : json-server sur http://localhost:3001 (--delay 500)
npm run dev   # Terminal 2 : application Vite
```

## Tests unitaires (SL-202)

```bash
npm test
```

Lance les tests Vitest sur le reducer et les sélecteurs du panier (`src/features/cartSlice.test.js`).

## Comptes de test et codes promo

| Rôle   | Email                | Mot de passe |
| ------ | -------------------- | ------------ |
| Admin  | `admin@shoplite.ma`  | `admin1234`  |
| Client | `salma@exemple.ma`   | `client1234` |

- Code promo actif : `ETUDIANT10` (−10 %)
- Code promo inactif (test erreur) : `SOLDES30`

## Structure simple du projet

- `src/app/api.js` : helper `requete()` (fetch vers `localhost:3001`) et `prix()` (format MAD depuis les centimes).
- `src/app/store.js` : `configureStore` + persistance `localStorage` (`cart`, `auth`, `favorites`).
- `src/features/productsSlice.js` : chargement catalogue/fiche/accueil + CRUD admin.
- `src/features/cartSlice.js` : actions du panier, code promo et sélecteurs mémorisés (`createSelector`).
- `src/features/userSlices.js` : `auth` (sans mot de passe), `orders` (client + admin + annulation qui restaure le stock) et `favorites`.
- `src/features/uiSlice.js` : notifications toast et tiroir du panier.
- `src/pages/` : `HomePage.jsx`, `Shop.jsx`, `Account.jsx`, `Admin.jsx`, `NotFoundPage.jsx`.

## Tickets couverts

- **Sprint 1** : SL-101 (routage & layout), SL-103 (catalogue paginé), SL-104 (recherche, filtres URL, tri, annulation de requête).
- **Sprint 2** : SL-201 (fiche produit, fil d’Ariane, galerie, quantité bornée, similaires), SL-202 (panier + sélecteurs + tests Vitest), SL-203 (page panier + code promo + confirmation suppression), SL-204 (badge, tiroir panier, toasts), SL-205 (persistance `localStorage` + favoris + tout ajouter).
- **Sprint 3** : SL-301 (inscription/connexion), SL-302 (`ProtectedRoute` & `AdminRoute`), SL-303 (tunnel 3 étapes + Luhn), SL-304 (création commande + contrôle/décrément stock), SL-305 (compte + historique + commander à nouveau).
- **Sprint 4** : SL-401 (CRUD produits admin), SL-402 (commandes admin + restauration stock + tableau de bord), SL-403 (responsive mobile 375px + menu burger + focus clavier).

## Flux Redux (exemple : « Ajouter au panier »)

1. L’utilisateur clique sur **Ajouter** dans `ProductCard`.
2. Le composant appelle `dispatch(ajouterAuPanier({ produit }))`.
3. Le reducer de `cartSlice` met à jour `state.cart.items` (via Immer, sans dépasser le stock).
4. Le store enregistre le nouvel état et sauvegarde `cart` dans `localStorage`.
5. Le sélecteur `selectNombreArticles` recalcule le total d’articles.
6. `Header` se met à jour automatiquement et affiche le nouveau badge du panier.
