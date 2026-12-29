import { createBrowserRouter } from "react-router-dom";
import Layout from "./components/layout/Layout";
import HomePage from "./pages/HomePage";
import { CatalogPage, ProductPage, FavoritesPage } from "./pages/Shop";
import * as A from "./pages/Account";
import * as Adm from "./pages/Admin";
import NotFoundPage from "./pages/NotFoundPage";

export const router = createBrowserRouter([
  {
    element: <Layout />,
    children: [
      { path: "/", element: <HomePage />, handle: { titre: "Accueil" } },
      { path: "/produits", element: <CatalogPage />, handle: { titre: "Catalogue" } },
      { path: "/produits/:id", element: <ProductPage />, handle: { titre: "Produit" } },
      { path: "/panier", element: <A.CartPage />, handle: { titre: "Panier" } },
      { path: "/favoris", element: <FavoritesPage />, handle: { titre: "Favoris" } },
      { path: "/connexion", element: <A.AuthPage />, handle: { titre: "Connexion" } },
      { path: "/inscription", element: <A.AuthPage inscription />, handle: { titre: "Inscription" } },
      {
        element: <A.ProtectedRoute />,
        children: [
          { path: "/commande", element: <A.CheckoutPage />, handle: { titre: "Commande" } },
          {
            path: "/commande/confirmation/:id",
            element: <A.ConfirmationPage />,
            handle: { titre: "Confirmation" },
          },
          { path: "/compte", element: <A.AccountPage />, handle: { titre: "Mon compte" } },
          { path: "/compte/commandes", element: <A.OrdersPage />, handle: { titre: "Mes commandes" } },
        ],
      },
      {
        element: <A.AdminRoute />,
        children: [
          { path: "/admin", element: <Adm.AdminDashboardPage />, handle: { titre: "Admin" } },
          {
            path: "/admin/produits",
            element: <Adm.AdminProductsPage />,
            handle: { titre: "Gestion des produits" },
          },
          {
            path: "/admin/produits/nouveau",
            element: <Adm.AdminProductFormPage />,
            handle: { titre: "Nouveau produit" },
          },
          {
            path: "/admin/produits/:id",
            element: <Adm.AdminProductFormPage />,
            handle: { titre: "Modifier le produit" },
          },
          {
            path: "/admin/commandes",
            element: <Adm.AdminOrdersPage />,
            handle: { titre: "Gestion des commandes" },
          },
        ],
      },
      { path: "*", element: <NotFoundPage />, handle: { titre: "Page introuvable" } },
    ],
  },
]);
