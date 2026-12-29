import { useEffect } from "react";
import { Link } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { CATEGORIES, fetchAccueil } from "../features/productsSlice";
import ProductCard from "../components/ProductCard";

export default function HomePage() {
  const dispatch = useDispatch();
  const { topProduits, nouveauxProduits, statut, erreur } = useSelector((s) => s.products);

  useEffect(() => {
    const promesse = dispatch(fetchAccueil());
    return () => promesse.abort();
  }, [dispatch]);

  return (
    <div className="stack-lg">
      <section className="hero">
        <h1>L’artisanat marocain, fait main</h1>
        <p className="muted">
          Maroquinerie, céramique, textile et cosmétiques naturels de notre coopérative d’artisans.
        </p>
        <Link to="/produits" className="btn">
          Découvrir le catalogue
        </Link>
      </section>

      <section>
        <h2>Catégories</h2>
        <div className="categories-grille">
          {CATEGORIES.map((c) => (
            <Link key={c.id} to={`/produits?cat=${c.id}`} className="categorie-carte">
              {c.nom}
            </Link>
          ))}
        </div>
      </section>

      {statut === "failed" && (
        <p role="alert" className="erreur">
          {erreur}{" "}
          <button type="button" onClick={() => dispatch(fetchAccueil())}>
            Réessayer
          </button>
        </p>
      )}

      <section>
        <div className="section-entete">
          <h2>Les mieux notés</h2>
          <Link to="/produits?tri=note">Voir tout</Link>
        </div>
        {statut === "loading" && !topProduits.length ? (
          <div className="grille">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="carte skeleton" />
            ))}
          </div>
        ) : (
          <div className="grille">
            {topProduits.map((p) => (
              <ProductCard key={p.id} produit={p} />
            ))}
          </div>
        )}
      </section>

      <section>
        <div className="section-entete">
          <h2>Nouveautés</h2>
          <Link to="/produits?tri=nouveau">Voir tout</Link>
        </div>
        <div className="grille">
          {nouveauxProduits.map((p) => (
            <ProductCard key={p.id} produit={p} />
          ))}
        </div>
      </section>
    </div>
  );
}
