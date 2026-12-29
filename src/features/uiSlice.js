import { createSlice, nanoid } from "@reduxjs/toolkit";

// État d'interface partagé : notifications toast et tiroir du panier
const uiSlice = createSlice({
  name: "ui",
  initialState: { toasts: [], drawerOuvert: false },
  reducers: {
    afficherToast: {
      reducer(state, action) {
        state.toasts.push(action.payload);
      },
      prepare({ message, type = "succes" }) {
        return { payload: { id: nanoid(), message, type } };
      },
    },
    retirerToast(state, action) {
      state.toasts = state.toasts.filter((t) => t.id !== action.payload);
    },
    ouvrirDrawer(state) {
      state.drawerOuvert = true;
    },
    fermerDrawer(state) {
      state.drawerOuvert = false;
    },
  },
});

export const { afficherToast, retirerToast, ouvrirDrawer, fermerDrawer } = uiSlice.actions;
export default uiSlice.reducer;
