import { createSlice, createAsyncThunk, createSelector } from "@reduxjs/toolkit";
import { requete } from "../app/api";
import {
  ajouterAuPanier,
  ajusterStock,
  viderPanier,
  selectSousTotal,
  selectLivraison,
  selectRemise,
  selectTotal,
} from "./cartSlice";

// Retire le mot de passe avant de mettre l'utilisateur dans Redux / localStorage
const sansMotDePasse = ({ password, ...u }) => u;

export const STATUTS_COMMANDE = {
  en_attente: { label: "En attente", couleur: "orange" },
  expediee: { label: "Expédiée", couleur: "bleu" },
  livree: { label: "Livrée", couleur: "vert" },
  annulee: { label: "Annulée", couleur: "rouge" },
};

export const login = createAsyncThunk("auth/login", async ({ email, password }) => {
  const { donnees } = await requete(`/users?email=${encodeURIComponent(email)}`);
  if (donnees[0]?.password !== password) throw new Error("Email ou mot de passe incorrect");
  return sansMotDePasse(donnees[0]);
});

export const inscrire = createAsyncThunk("auth/inscrire", async ({ nom, email, password }) => {
  const { donnees } = await requete(`/users?email=${encodeURIComponent(email)}`);
  if (donnees.length) throw new Error("Cet email existe déjà");
  const res = await requete("/users", {
    method: "POST",
    body: JSON.stringify({ nom, email, password, role: "client" }),
  });
  return sansMotDePasse(res.donnees);
});

const auth = createSlice({
  name: "auth",
  initialState: { user: null },
  reducers: {
    deconnecter(s) {
      s.user = null;
    },
  },
  extraReducers: (b) => {
    b.addCase(login.fulfilled, (s, a) => {
      s.user = a.payload;
    }).addCase(inscrire.fulfilled, (s, a) => {
      s.user = a.payload;
    });
  },
});

export const passerCommande = createAsyncThunk(
  "orders/passer",
  async (adresse, { getState, dispatch }) => {
    const state = getState();
    const items = state.cart.items;
    const commande = {
      userId: state.auth.user.id,
      adresse,
      items: items.map(({ id, titre, prix, quantite }) => ({
        productId: id,
        titre,
        prix,
        quantite,
      })),
      sousTotal: selectSousTotal(state),
      livraison: selectLivraison(state),
      remise: selectRemise(state),
      total: selectTotal(state),
      statut: "en_attente",
      creeLe: new Date().toISOString(),
    };
    const produits = await Promise.all(
      items.map(async (i) => (await requete(`/products/${i.id}`)).donnees)
    );
    const manque = produits.filter((p, k) => p.stock < items[k].quantite);
    if (manque.length) {
      manque.forEach((p) => dispatch(ajusterStock({ id: p.id, stock: p.stock })));
      throw new Error(
        "Stock insuffisant, panier ajusté : " + manque.map((p) => p.titre).join(", ")
      );
    }
    const { donnees } = await requete("/orders", {
      method: "POST",
      body: JSON.stringify(commande),
    });
    await Promise.all(
      produits.map((p, k) =>
        requete(`/products/${p.id}`, {
          method: "PATCH",
          body: JSON.stringify({ stock: p.stock - items[k].quantite }),
        })
      )
    );
    dispatch(viderPanier());
    return donnees;
  }
);

export const fetchCommandes = createAsyncThunk("orders/liste", async (userId) =>
  (await requete(`/orders?userId=${userId}&_sort=creeLe&_order=desc`)).donnees
);

export const fetchToutesCommandes = createAsyncThunk("orders/toutes", async () =>
  (await requete("/orders?_sort=creeLe&_order=desc")).donnees
);

// Change le statut d'une commande ; si on annule, on remet le stock des produits
export const changerStatutCommande = createAsyncThunk(
  "orders/changerStatut",
  async ({ commande, statut }) => {
    const { donnees } = await requete(`/orders/${commande.id}`, {
      method: "PATCH",
      body: JSON.stringify({ statut }),
    });
    if (statut === "annulee" && commande.statut !== "annulee") {
      await Promise.all(
        commande.items.map(async (item) => {
          try {
            const { donnees: produit } = await requete(`/products/${item.productId}`);
            await requete(`/products/${item.productId}`, {
              method: "PATCH",
              body: JSON.stringify({ stock: produit.stock + item.quantite }),
            });
          } catch {
            // Produit supprimé depuis la commande
          }
        })
      );
    }
    return donnees;
  }
);

// Remet dans le panier les articles d'une ancienne commande encore en stock
export const commanderANouveau = createAsyncThunk(
  "orders/commanderANouveau",
  async (items, { dispatch }) => {
    let ajoutes = 0;
    for (const item of items) {
      try {
        const { donnees: produit } = await requete(`/products/${item.productId}`);
        if (produit.stock > 0) {
          dispatch(ajouterAuPanier({ produit, quantite: item.quantite }));
          ajoutes += 1;
        }
      } catch {
        // Produit supprimé
      }
    }
    return ajoutes;
  }
);

const orders = createSlice({
  name: "orders",
  initialState: { items: [], statut: "idle", erreur: null },
  reducers: {},
  extraReducers: (b) => {
    b.addCase(fetchCommandes.pending, (s) => {
      s.statut = "loading";
      s.erreur = null;
    })
      .addCase(fetchCommandes.fulfilled, (s, a) => {
        s.items = a.payload;
        s.statut = "succeeded";
      })
      .addCase(fetchCommandes.rejected, (s, a) => {
        s.statut = "failed";
        s.erreur = a.error.message;
      })
      .addCase(fetchToutesCommandes.pending, (s) => {
        s.statut = "loading";
        s.erreur = null;
      })
      .addCase(fetchToutesCommandes.fulfilled, (s, a) => {
        s.items = a.payload;
        s.statut = "succeeded";
      })
      .addCase(fetchToutesCommandes.rejected, (s, a) => {
        s.statut = "failed";
        s.erreur = a.error.message;
      })
      .addCase(passerCommande.fulfilled, (s, a) => {
        s.items.unshift(a.payload);
      })
      .addCase(changerStatutCommande.fulfilled, (s, a) => {
        const i = s.items.findIndex((o) => o.id === a.payload.id);
        if (i >= 0) s.items[i] = a.payload;
      });
  },
});

// Sélecteurs d'agrégation pour le tableau de bord admin (SL-402)
const selectAllOrders = (s) => s.orders.items;
const selectCommandesActives = createSelector([selectAllOrders], (list) =>
  list.filter((o) => o.statut !== "annulee")
);
export const selectChiffreAffaires = createSelector([selectCommandesActives], (list) =>
  list.reduce((somme, o) => somme + o.total, 0)
);
export const selectNombreCommandes = createSelector([selectAllOrders], (list) => list.length);
export const selectPanierMoyen = createSelector(
  [selectChiffreAffaires, selectCommandesActives],
  (ca, actives) => (actives.length ? Math.round(ca / actives.length) : 0)
);
export const selectProduitsEnRupture = createSelector(
  [(s) => s.products.items],
  (produits) => produits.filter((p) => p.stock === 0).length
);

const favorites = createSlice({
  name: "favorites",
  initialState: { items: [] },
  reducers: {
    basculerFavori(s, { payload }) {
      const k = s.items.findIndex((p) => p.id === payload.id);
      if (k >= 0) s.items.splice(k, 1);
      else s.items.push(payload);
    },
  },
});

export const { deconnecter } = auth.actions;
export const { basculerFavori } = favorites.actions;
export const authReducer = auth.reducer;
export const ordersReducer = orders.reducer;
export const favoritesReducer = favorites.reducer;
