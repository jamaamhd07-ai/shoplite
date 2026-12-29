import { useEffect } from "react";
import { Outlet, ScrollRestoration, useMatches } from "react-router-dom";
import Header from "./Header";
import Footer from "./Footer";
import ToastContainer from "../ToastContainer";
import CartDrawer from "../CartDrawer";
import styles from "./Layout.module.css";

export default function Layout() {
  const titre = useMatches().at(-1)?.handle?.titre;

  useEffect(() => {
    document.title = titre ? `${titre} — ShopLite` : "ShopLite";
  }, [titre]);

  return (
    <div className={styles.page}>
      <Header />
      <main className={styles.contenu}>
        <Outlet />
      </main>
      <Footer />
      <CartDrawer />
      <ToastContainer />
      <ScrollRestoration />
    </div>
  );
}
