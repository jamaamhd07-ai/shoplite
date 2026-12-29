import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import { requete } from "../app/api";

export const CATEGORIES = [
  { id: 1, nom: "Maroquinerie" },
  { id: 2, nom: "Céramique" },
  { id: 3, nom: "Textile" },
  { id: 4, nom: "Cosmétiques" },
];

export const nomCategorie = (id) =>
  CATEGORIES.find((c) => c.id === Number(id))?.nom ?? "Catégorie";

export const fetchProduits = createAsyncThunk("products/liste", async (query, { signal }) => {
  const { donnees, total } = await requete(`/products?${query}`, { signal });
  return { items: donnees, total };
});

export const fetchProduit = createAsyncThunk("products/un", async (id, { signal }) => {
  const produit = (await requete(`/products/${id}`, { signal })).donnees;
  const { donnees } = await requete(
    `/products?categoryId=${produit.categoryId}&id_ne=${id}&_limit=4`,
    { signal }
  );
  return { produit, similaires: donnees };
});

export const fetchAccueil = createAsyncThunk("products/accueil", async (_, { signal }) => {
  const [top, nouveaux] = await Promise.all([
    requete("/products?_sort=note&_order=desc&_limit=8", { signal }),
    requete("/products?_sort=creeLe&_order=desc&_limit=4", { signal }),
  ]);
  return { topProduits: top.donnees, nouveauxProduits: nouveaux.donnees };
});

export const creerProduit = createAsyncThunk("products/creer", async (produit) => {
  const { donnees } = await requete("/products", {
    method: "POST",
    body: JSON.stringify({ ...produit, creeLe: new Date().toISOString() }),
  });
  return donnees;
});

export const modifierProduit = createAsyncThunk("products/modifier", async ({ id, ...modifs }) => {
  const { donnees } = await requete(`/products/${id}`, {
    method: "PATCH",
    body: JSON.stringify(modifs),
  });
  return donnees;
});

export const supprimerProduit = createAsyncThunk("products/supprimer", async (id) => {
  await requete(`/products/${id}`, { method: "DELETE" });
  return id;
});

const slice = createSlice({
  name: "products",
  initialState: {
    items: [],
    total: 0,
    produit: null,
    similaires: [],
    topProduits: [],
    nouveauxProduits: [],
    statut: "idle",
    erreur: null,
  },
  reducers: {},
  extraReducers: (b) => {
    for (const thunk of [fetchProduits, fetchProduit, fetchAccueil]) {
      b.addCase(thunk.pending, (s) => {
        s.statut = "loading";
        s.erreur = null;
      })
        .addCase(thunk.fulfilled, (s, a) => {
          Object.assign(s, a.payload);
          s.statut = "succeeded";
        })
        .addCase(thunk.rejected, (s, a) => {
          if (a.meta.aborted) return;
          s.statut = "failed";
          s.erreur = a.error.message;
        });
    }

    b.addCase(creerProduit.fulfilled, (s, a) => {
      s.items.unshift(a.payload);
      s.total += 1;
    })
      .addCase(modifierProduit.fulfilled, (s, a) => {
        const i = s.items.findIndex((p) => p.id === a.payload.id);
        if (i >= 0) s.items[i] = a.payload;
        if (s.produit?.id === a.payload.id) s.produit = a.payload;
      })
      .addCase(supprimerProduit.fulfilled, (s, a) => {
        s.items = s.items.filter((p) => p.id !== a.payload);
        s.total = Math.max(0, s.total - 1);
      });
  },
});

export default slice.reducer;
