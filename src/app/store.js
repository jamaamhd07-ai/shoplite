import { configureStore } from "@reduxjs/toolkit";
import products from "../features/productsSlice";
import cart from "../features/cartSlice";
import ui from "../features/uiSlice";
import {
  authReducer as auth,
  ordersReducer as orders,
  favoritesReducer as favorites,
} from "../features/userSlices";

const CLE_STORAGE = "shoplite";

function chargerEtat() {
  try {
    const brut = localStorage.getItem(CLE_STORAGE);
    return brut ? JSON.parse(brut) : undefined;
  } catch {
    // localStorage corrompu : on repart sur l'état initial
    return undefined;
  }
}

export const store = configureStore({
  reducer: { products, cart, auth, orders, favorites, ui },
  preloadedState: chargerEtat(),
});

// On sauvegarde uniquement cart, auth et favorites quand l'un d'eux change
let precedent;
store.subscribe(() => {
  const { cart, auth, favorites } = store.getState();
  if (
    cart === precedent?.cart &&
    auth === precedent?.auth &&
    favorites === precedent?.favorites
  ) {
    return;
  }
  precedent = { cart, auth, favorites };
  try {
    localStorage.setItem(CLE_STORAGE, JSON.stringify(precedent));
  } catch {
    // Ignore les erreurs de quota storage
  }
});
