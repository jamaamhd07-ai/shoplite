import { createSlice, createAsyncThunk, createSelector } from "@reduxjs/toolkit";
import { requete } from "../app/api";

export const appliquerPromo = createAsyncThunk("cart/promo", async (code, { rejectWithValue }) => {
  const { donnees } = await requete(`/promos?code=${encodeURIComponent(code.trim().toUpperCase())}&actif=true`);
  return donnees[0] ?? rejectWithValue("Code invalide");
});

const borner = (q, stock) => Math.max(1, Math.min(q, stock));
const slice = createSlice({
  name: "cart",
  initialState: { items: [], promo: null },
  reducers: {
    ajouterAuPanier(s, { payload: { produit, quantite = 1 } }) {
      if (produit.stock < 1) return;
      const l = s.items.find((i) => i.id === produit.id);
      if (l) { l.stock = produit.stock; l.quantite = borner(l.quantite + quantite, produit.stock); }
      else s.items.push({ id: produit.id, titre: produit.titre, prix: produit.prix,
        stock: produit.stock, quantite: borner(quantite, produit.stock) });
    },
    changerQuantite(s, { payload }) {
      const l = s.items.find((i) => i.id === payload.id);
      if (l) l.quantite = borner(payload.quantite, l.stock);
    },
    ajusterStock(s, { payload: { id, stock } }) {
      const l = s.items.find((i) => i.id === id);
      if (l) { l.stock = stock; l.quantite = Math.min(l.quantite, stock); }
      s.items = s.items.filter((i) => i.quantite > 0);
    },
    retirerDuPanier(s, a) { s.items = s.items.filter((i) => i.id !== a.payload); },
    retirerPromo(s) { s.promo = null; },
    viderPanier() { return { items: [], promo: null }; },
  },
  extraReducers: (b) => b.addCase(appliquerPromo.fulfilled, (s, a) => { s.promo = a.payload; }),
});
export const { ajouterAuPanier, changerQuantite, ajusterStock, retirerDuPanier, retirerPromo, viderPanier } = slice.actions;
export default slice.reducer;

const selectItems = (s) => s.cart.items;
export const selectNombreArticles = createSelector([selectItems], (items) => items.reduce((n, i) => n + i.quantite, 0));
export const selectSousTotal = createSelector([selectItems], (items) => items.reduce((t, i) => t + i.prix * i.quantite, 0));
export const selectLivraison = createSelector([selectSousTotal], (st) => (st === 0 || st >= 50000 ? 0 : 3500));
export const selectRemise = createSelector([selectSousTotal, (s) => s.cart.promo],
  (st, p) => (p ? Math.round((st * p.pourcentage) / 100) : 0));
export const selectTotal = createSelector([selectSousTotal, selectLivraison, selectRemise], (st, l, r) => st + l - r);
