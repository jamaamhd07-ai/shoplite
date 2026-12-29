import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { selectNombreArticles } from "../../features/cartSlice";
import { ouvrirDrawer } from "../../features/uiSlice";
import styles from "./Layout.module.css";

export default function Header() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const nombre = useSelector(selectNombreArticles);
  const user = useSelector((s) => s.auth.user);
  const [recherche, setRecherche] = useState("");
  const [menuOuvert, setMenuOuvert] = useState(false);

  const badge = nombre > 99 ? "99+" : nombre;

  function chercher(e) {
    e.preventDefault();
    const q = recherche.trim();
    navigate(q ? `/produits?q=${encodeURIComponent(q)}` : "/produits");
    setMenuOuvert(false);
  }

  const classeLien = ({ isActive }) => (isActive ? styles.actif : styles.lien);

  return (
    <header className={styles.header}>
      <div className={styles.headerTop}>
        <Link to="/" className={styles.logo} onClick={() => setMenuOuvert(false)}>
          ShopLite
        </Link>

        <form className={styles.searchForm} onSubmit={chercher} role="search">
          <input
            type="search"
            placeholder="Rechercher un produit…"
            aria-label="Rechercher un produit"
            value={recherche}
            onChange={(e) => setRecherche(e.target.value)}
          />
          <button type="submit">Chercher</button>
        </form>

        <div className={styles.actionsMobile}>
          <button
            type="button"
            className={styles.panierBtn}
            aria-label={`Ouvrir le panier (${nombre} articles)`}
            onClick={() => dispatch(ouvrirDrawer())}
          >
            🛒 Panier {nombre > 0 && <span className={styles.badge}>{badge}</span>}
          </button>
          <button
            type="button"
            className={styles.burgerBtn}
            aria-label="Menu"
            aria-expanded={menuOuvert}
            onClick={() => setMenuOuvert((o) => !o)}
          >
            {menuOuvert ? "✕" : "☰"}
          </button>
        </div>
      </div>

      <nav
        className={`${styles.nav} ${menuOuvert ? styles.navOuverte : ""}`}
        aria-label="Navigation principale"
        onClick={() => setMenuOuvert(false)}
      >
        <NavLink to="/" end className={classeLien}>
          Accueil
        </NavLink>
        <NavLink to="/produits" className={classeLien}>
          Produits
        </NavLink>
        <NavLink to="/favoris" className={classeLien}>
          Favoris
        </NavLink>
        {user?.role === "admin" && (
          <NavLink to="/admin" className={classeLien}>
            Admin
          </NavLink>
        )}
        <NavLink to={user ? "/compte" : "/connexion"} className={classeLien}>
          {user ? user.nom : "Connexion"}
        </NavLink>
      </nav>
    </header>
  );
}
