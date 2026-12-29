import { useEffect } from "react";
import { Link } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { fermerDrawer } from "../features/uiSlice";
import { selectNombreArticles, selectSousTotal } from "../features/cartSlice";
import { prix } from "../app/api";

export default function CartDrawer() {
  const dispatch = useDispatch();
  const ouvert = useSelector((s) => s.ui.drawerOuvert);
  const items = useSelector((s) => s.cart.items);
  const nb = useSelector(selectNombreArticles);
  const sousTotal = useSelector(selectSousTotal);

  useEffect(() => {
    if (!ouvert) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") dispatch(fermerDrawer());
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [dispatch, ouvert]);

  if (!ouvert) return null;

  return (
    <div className="drawer-fond" onClick={() => dispatch(fermerDrawer())}>
      <aside
        className="drawer"
        role="dialog"
        aria-modal="true"
        aria-label="Aperçu du panier"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="drawer-entete">
          <h2>Mon panier ({nb})</h2>
          <button
            type="button"
            className="btn-icone"
            aria-label="Fermer le panier"
            onClick={() => dispatch(fermerDrawer())}
          >
            ×
          </button>
        </div>

        <div className="drawer-corps">
          {items.length === 0 ? (
            <p className="muted">Votre panier est vide.</p>
          ) : (
            <ul className="drawer-liste">
              {items.map((item) => (
                <li key={item.id} className="drawer-item">
                  <span>
                    {item.titre} <strong>× {item.quantite}</strong>
                  </span>
                  <span>{prix(item.prix * item.quantite)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="drawer-pied">
          <div className="ligne-total">
            <span>Sous-total</span>
            <strong>{prix(sousTotal)}</strong>
          </div>
          <Link to="/panier" className="btn btn-secondaire" onClick={() => dispatch(fermerDrawer())}>
            Voir le panier
          </Link>
          {items.length > 0 && (
            <Link to="/commande" className="btn" onClick={() => dispatch(fermerDrawer())}>
              Commander
            </Link>
          )}
        </div>
      </aside>
    </div>
  );
}
