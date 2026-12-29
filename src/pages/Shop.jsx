import { useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import {
  CATEGORIES,
  fetchProduits,
  fetchProduit,
  nomCategorie,
} from "../features/productsSlice";
import { ajouterAuPanier } from "../features/cartSlice";
import { basculerFavori } from "../features/userSlices";
import { afficherToast } from "../features/uiSlice";
import { prix } from "../app/api";
import ProductCard from "../components/ProductCard";
import RatingStars from "../components/RatingStars";

const PAR_PAGE = 12;

const Grille = ({ produits }) => (
  <div className="grille">
    {produits.map((p) => (
      <ProductCard key={p.id} produit={p} />
    ))}
  </div>
);

export function CatalogPage() {
  const [params, setParams] = useSearchParams();
  const dispatch = useDispatch();
  const { items, total, statut, erreur } = useSelector((s) => s.products);
  const val = (k) => params.get(k) ?? "";
  const page = Number(val("page") || 1);
  const totalPages = Math.max(1, Math.ceil(total / PAR_PAGE));

  const q = new URLSearchParams({ _page: page, _limit: PAR_PAGE });
  if (val("q")) q.set("q", val("q"));
  if (val("cat")) q.set("categoryId", val("cat"));
  if (val("min")) q.set("prix_gte", val("min") * 100);
  if (val("max")) q.set("prix_lte", val("max") * 100);
  if (val("note")) q.set("note_gte", val("note"));
  if (val("stock")) q.set("stock_gte", 1);
  const tris = {
    prix_asc: ["prix", "asc"],
    prix_desc: ["prix", "desc"],
    note: ["note", "desc"],
    nouveau: ["creeLe", "desc"],
  };
  if (tris[val("tri")]) {
    q.set("_sort", tris[val("tri")][0]);
    q.set("_order", tris[val("tri")][1]);
  }
  const query = q.toString();

  useEffect(() => {
    const promesse = dispatch(fetchProduits(query));
    return () => promesse.abort();
  }, [dispatch, query]);

  function changer(k, v) {
    const p = new URLSearchParams(params);
    if (v) p.set(k, v);
    else p.delete(k);
    if (k !== "page") p.delete("page");
    setParams(p);
  }

  return (
    <>
      <div className="section-entete">
        <h1>Catalogue</h1>
        <span className="muted">
          {total} produit{total > 1 ? "s" : ""}
        </span>
      </div>

      <div className="filtres">
        <input
          placeholder="Rechercher"
          aria-label="Rechercher"
          value={val("q")}
          onChange={(e) => changer("q", e.target.value)}
        />
        <select
          aria-label="Catégorie"
          value={val("cat")}
          onChange={(e) => changer("cat", e.target.value)}
        >
          <option value="">Toutes catégories</option>
          {CATEGORIES.map((c) => (
            <option key={c.id} value={c.id}>
              {c.nom}
            </option>
          ))}
        </select>
        <input
          type="number"
          min="0"
          placeholder="Prix min (MAD)"
          aria-label="Prix min"
          value={val("min")}
          onChange={(e) => changer("min", e.target.value)}
        />
        <input
          type="number"
          min="0"
          placeholder="Prix max (MAD)"
          aria-label="Prix max"
          value={val("max")}
          onChange={(e) => changer("max", e.target.value)}
        />
        <select
          aria-label="Note minimale"
          value={val("note")}
          onChange={(e) => changer("note", e.target.value)}
        >
          <option value="">Toutes notes</option>
          <option value="3">3 et +</option>
          <option value="4">4 et +</option>
        </select>
        <select
          aria-label="Trier"
          value={val("tri")}
          onChange={(e) => changer("tri", e.target.value)}
        >
          <option value="">Trier par…</option>
          <option value="prix_asc">Prix croissant</option>
          <option value="prix_desc">Prix décroissant</option>
          <option value="note">Meilleures notes</option>
          <option value="nouveau">Nouveautés</option>
        </select>
        <label className="checkbox-label">
          <input
            type="checkbox"
            checked={Boolean(val("stock"))}
            onChange={(e) => changer("stock", e.target.checked ? "1" : "")}
          />{" "}
          En stock uniquement
        </label>
        <button type="button" className="btn-secondaire" onClick={() => setParams({})}>
          Réinitialiser
        </button>
      </div>

      {statut === "loading" ? (
        <div className="grille" aria-label="Chargement des produits">
          {Array.from({ length: PAR_PAGE }).map((_, i) => (
            <div key={i} className="carte skeleton" />
          ))}
        </div>
      ) : statut === "failed" ? (
        <div role="alert" className="etat-bloc">
          <p>{erreur}</p>
          <button type="button" onClick={() => dispatch(fetchProduits(query))}>
            Réessayer
          </button>
        </div>
      ) : items.length === 0 ? (
        <div className="etat-bloc">
          <p>Aucun produit ne correspond.</p>
          <button type="button" onClick={() => setParams({})}>
            Réinitialiser les filtres
          </button>
        </div>
      ) : (
        <Grille produits={items} />
      )}

      {totalPages > 1 && (
        <div className="pagination">
          <button
            type="button"
            className="btn-secondaire"
            disabled={page <= 1}
            onClick={() => changer("page", String(page - 1))}
          >
            Précédent
          </button>
          <span>
            Page {page} / {totalPages}
          </span>
          <button
            type="button"
            className="btn-secondaire"
            disabled={page >= totalPages}
            onClick={() => changer("page", String(page + 1))}
          >
            Suivant
          </button>
        </div>
      )}
    </>
  );
}

export function ProductPage() {
  const { id } = useParams();
  const dispatch = useDispatch();
  const { produit, similaires, statut } = useSelector((s) => s.products);
  const auPanier = useSelector(
    (s) => s.cart.items.find((i) => i.id === Number(id))?.quantite ?? 0
  );
  const favori = useSelector((s) =>
    s.favorites.items.some((p) => p.id === Number(id))
  );
  const [imageIndex, setImageIndex] = useState(0);
  const [quantite, setQuantite] = useState(1);

  useEffect(() => {
    setImageIndex(0);
    setQuantite(1);
    const promesse = dispatch(fetchProduit(id));
    return () => promesse.abort();
  }, [dispatch, id]);

  if (statut === "failed") {
    return (
      <div role="alert" className="etat-bloc">
        <h1>Produit introuvable</h1>
        <p className="muted">Ce produit n’existe pas ou le serveur est indisponible.</p>
        <Link to="/produits" className="btn">
          Retour au catalogue
        </Link>
      </div>
    );
  }

  if (statut === "loading" || produit?.id !== Number(id)) {
    return <p>Chargement…</p>;
  }

  const restant = Math.max(0, produit.stock - auPanier);
  const qteValide = Math.min(quantite, Math.max(1, restant));
  const texteStock =
    produit.stock === 0
      ? "Rupture de stock"
      : produit.stock <= 5
        ? `Plus que ${produit.stock} en stock !`
        : `En stock (${produit.stock} disponibles)`;

  function ajouter() {
    dispatch(ajouterAuPanier({ produit, quantite: qteValide }));
    dispatch(
      afficherToast({ message: `${qteValide} × ${produit.titre} ajouté au panier` })
    );
    setQuantite(1);
  }

  return (
    <div className="stack-lg">
      <nav className="fil-ariane" aria-label="Fil d’Ariane">
        <Link to="/">Accueil</Link> /{" "}
        <Link to={`/produits?cat=${produit.categoryId}`}>
          {nomCategorie(produit.categoryId)}
        </Link>{" "}
        / <span>{produit.titre}</span>
      </nav>

      <div className="fiche-produit">
        <div>
          <img
            src={produit.images[imageIndex] ?? produit.images[0]}
            alt={produit.titre}
            className="fiche-image"
          />
          {produit.images.length > 1 && (
            <div className="miniatures">
              {produit.images.map((img, i) => (
                <button
                  key={img}
                  type="button"
                  className={i === imageIndex ? "miniature active" : "miniature"}
                  onClick={() => setImageIndex(i)}
                >
                  <img src={img} alt={`${produit.titre} ${i + 1}`} />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="fiche-infos">
          <h1>{produit.titre}</h1>
          <RatingStars note={produit.note} nbAvis={produit.nbAvis} />
          <p className="fiche-prix">{prix(produit.prix)}</p>
          <p className={produit.stock <= 5 ? "texte-alerte" : "texte-succes"}>
            {texteStock}
          </p>
          <p>{produit.description}</p>

          <div className="fiche-actions">
            <div className="qte-selecteur">
              <button
                type="button"
                className="btn-secondaire"
                disabled={qteValide <= 1 || restant === 0}
                onClick={() => setQuantite((q) => Math.max(1, q - 1))}
              >
                −
              </button>
              <span>{restant === 0 ? 0 : qteValide}</span>
              <button
                type="button"
                className="btn-secondaire"
                disabled={qteValide >= restant}
                onClick={() => setQuantite((q) => Math.min(restant, q + 1))}
              >
                +
              </button>
            </div>
            <button type="button" disabled={restant === 0} onClick={ajouter}>
              {produit.stock === 0
                ? "Rupture de stock"
                : restant === 0
                  ? "Stock déjà au panier"
                  : "Ajouter au panier"}
            </button>
            <button
              type="button"
              className={favori ? "btn-favori actif" : "btn-favori"}
              aria-pressed={favori}
              aria-label="Favori"
              onClick={() => dispatch(basculerFavori(produit))}
            >
              {favori ? "♥" : "♡"}
            </button>
          </div>
          {auPanier > 0 && (
            <p className="muted">Déjà {auPanier} dans votre panier.</p>
          )}
        </div>
      </div>

      {similaires.length > 0 && (
        <section>
          <h2>Produits similaires</h2>
          <Grille produits={similaires} />
        </section>
      )}
    </div>
  );
}

export function FavoritesPage() {
  const dispatch = useDispatch();
  const items = useSelector((s) => s.favorites.items);
  const enStock = items.filter((p) => p.stock > 0);

  function toutAjouter() {
    enStock.forEach((produit) => dispatch(ajouterAuPanier({ produit })));
    dispatch(
      afficherToast({
        message: `${enStock.length} produit(s) en stock ajouté(s) au panier`,
      })
    );
  }

  return (
    <>
      <div className="section-entete">
        <h1>Favoris</h1>
        {enStock.length > 0 && (
          <button type="button" onClick={toutAjouter}>
            Tout ajouter au panier ({enStock.length})
          </button>
        )}
      </div>
      {items.length ? (
        <Grille produits={items} />
      ) : (
        <div className="etat-bloc">
          <p>Vous n’avez aucun produit en favori.</p>
          <Link to="/produits" className="btn">
            Découvrir le catalogue
          </Link>
        </div>
      )}
    </>
  );
}
