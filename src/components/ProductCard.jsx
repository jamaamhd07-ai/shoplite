import { Link } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { ajouterAuPanier } from "../features/cartSlice";
import { basculerFavori } from "../features/userSlices";
import { afficherToast } from "../features/uiSlice";
import { prix } from "../app/api";
import RatingStars from "./RatingStars";

export default function ProductCard({ produit }) {
  const dispatch = useDispatch();
  const auPanier = useSelector(
    (s) => s.cart.items.find((i) => i.id === produit.id)?.quantite ?? 0
  );
  const favori = useSelector((s) =>
    s.favorites.items.some((p) => p.id === produit.id)
  );
  const epuise = produit.stock === 0 || auPanier >= produit.stock;

  function ajouter() {
    dispatch(ajouterAuPanier({ produit }));
    dispatch(afficherToast({ message: `${produit.titre} ajouté au panier` }));
  }

  return (
    <article className="carte">
      <Link to={`/produits/${produit.id}`} className="carte-image-lien">
        <img src={produit.images[0]} alt={produit.titre} />
        {produit.stock === 0 && <span className="badge-rupture">Rupture</span>}
      </Link>
      <Link to={`/produits/${produit.id}`} className="carte-titre">
        {produit.titre}
      </Link>
      <RatingStars note={produit.note} nbAvis={produit.nbAvis} />
      <strong className="carte-prix">{prix(produit.prix)}</strong>
      <div className="carte-actions">
        <button type="button" disabled={epuise} onClick={ajouter}>
          {produit.stock === 0 ? "Rupture" : epuise ? "Max atteint" : "Ajouter"}
        </button>
        <button
          type="button"
          className={favori ? "btn-favori actif" : "btn-favori"}
          aria-pressed={favori}
          aria-label={favori ? "Retirer des favoris" : "Ajouter aux favoris"}
          onClick={() => dispatch(basculerFavori(produit))}
        >
          {favori ? "♥" : "♡"}
        </button>
      </div>
    </article>
  );
}
