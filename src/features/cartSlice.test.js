import { describe, it, expect } from "vitest";
import cartReducer, {
  ajouterAuPanier,
  changerQuantite,
  ajusterStock,
  retirerDuPanier,
  viderPanier,
  selectNombreArticles,
  selectSousTotal,
  selectLivraison,
  selectRemise,
  selectTotal,
} from "./cartSlice";

const tajine = { id: 1, titre: "Tajine", prix: 20000, stock: 3 };
const savon = { id: 2, titre: "Savon", prix: 4500, stock: 5 };
const rupture = { id: 3, titre: "Tapis", prix: 80000, stock: 0 };

describe("cartSlice — reducer", () => {
  it("ajoute un nouveau produit au panier", () => {
    const state = cartReducer(undefined, ajouterAuPanier({ produit: tajine }));
    expect(state.items).toHaveLength(1);
    expect(state.items[0].quantite).toBe(1);
  });

  it("augmente la quantité si le produit est déjà présent", () => {
    let state = cartReducer(undefined, ajouterAuPanier({ produit: tajine, quantite: 1 }));
    state = cartReducer(state, ajouterAuPanier({ produit: tajine, quantite: 1 }));
    expect(state.items).toHaveLength(1);
    expect(state.items[0].quantite).toBe(2);
  });

  it("ne dépasse jamais le stock disponible", () => {
    let state = cartReducer(undefined, ajouterAuPanier({ produit: tajine, quantite: 2 }));
    state = cartReducer(state, ajouterAuPanier({ produit: tajine, quantite: 5 }));
    expect(state.items[0].quantite).toBe(3);
  });

  it("ignore un produit en rupture de stock", () => {
    const state = cartReducer(undefined, ajouterAuPanier({ produit: rupture }));
    expect(state.items).toHaveLength(0);
  });

  it("borne changerQuantite entre 1 et le stock", () => {
    let state = cartReducer(undefined, ajouterAuPanier({ produit: tajine }));
    state = cartReducer(state, changerQuantite({ id: 1, quantite: 99 }));
    expect(state.items[0].quantite).toBe(3);
    state = cartReducer(state, changerQuantite({ id: 1, quantite: 0 }));
    expect(state.items[0].quantite).toBe(1);
  });

  it("retire un article du panier", () => {
    let state = cartReducer(undefined, ajouterAuPanier({ produit: tajine }));
    state = cartReducer(state, retirerDuPanier(1));
    expect(state.items).toHaveLength(0);
  });

  it("vide complètement le panier et le code promo", () => {
    const depart = {
      items: [{ id: 1, titre: "Tajine", prix: 20000, stock: 3, quantite: 1 }],
      promo: { code: "ETUDIANT10", pourcentage: 10 },
    };
    const state = cartReducer(depart, viderPanier());
    expect(state).toEqual({ items: [], promo: null });
  });

  it("ajusterStock réduit la quantité ou supprime si stock = 0", () => {
    let state = cartReducer(undefined, ajouterAuPanier({ produit: tajine, quantite: 3 }));
    state = cartReducer(state, ajusterStock({ id: 1, stock: 2 }));
    expect(state.items[0].quantite).toBe(2);
    state = cartReducer(state, ajusterStock({ id: 1, stock: 0 }));
    expect(state.items).toHaveLength(0);
  });
});

describe("cartSlice — sélecteurs", () => {
  const makeState = (items, promo = null) => ({ cart: { items, promo } });

  it("calcule le nombre total d'articles", () => {
    const state = makeState([
      { ...tajine, quantite: 2 },
      { ...savon, quantite: 3 },
    ]);
    expect(selectNombreArticles(state)).toBe(5);
  });

  it("calcule le sous-total en centimes", () => {
    const state = makeState([
      { ...tajine, quantite: 2 }, // 40000
      { ...savon, quantite: 1 }, // 4500
    ]);
    expect(selectSousTotal(state)).toBe(44500);
  });

  it("calcule les frais de livraison (vide=0, <500=3500, >=500=0)", () => {
    expect(selectLivraison(makeState([]))).toBe(0);
    expect(selectLivraison(makeState([{ ...tajine, quantite: 2 }]))).toBe(3500);
    expect(selectLivraison(makeState([{ ...tajine, quantite: 3 }]))).toBe(0);
  });

  it("calcule la remise arrondie avec un code promo", () => {
    const state = makeState([{ id: 1, titre: "Objet", prix: 1999, stock: 5, quantite: 1 }], {
      code: "ETUDIANT10",
      pourcentage: 10,
    });
    expect(selectRemise(state)).toBe(200);
    expect(selectRemise(makeState([{ ...tajine, quantite: 1 }]))).toBe(0);
  });

  it("calcule le total final (sous-total + livraison - remise)", () => {
    const state = makeState(
      [
        { ...tajine, quantite: 2 }, // 40000
        { ...savon, quantite: 1 }, // 4500 -> sous-total 44500 (< 50000 -> livraison 3500)
      ],
      { code: "ETUDIANT10", pourcentage: 10 } // remise 4450
    );
    expect(selectTotal(state)).toBe(44500 + 3500 - 4450);
  });
});
