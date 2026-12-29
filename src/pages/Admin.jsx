import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import {
  CATEGORIES,
  fetchProduits,
  fetchProduit,
  creerProduit,
  modifierProduit,
  supprimerProduit,
  nomCategorie,
} from "../features/productsSlice";
import {
  fetchToutesCommandes,
  changerStatutCommande,
  STATUTS_COMMANDE,
  selectChiffreAffaires,
  selectNombreCommandes,
  selectPanierMoyen,
  selectProduitsEnRupture,
} from "../features/userSlices";
import { afficherToast } from "../features/uiSlice";
import { prix } from "../app/api";
import ConfirmModal from "../components/ConfirmModal";

export function AdminDashboardPage() {
  const dispatch = useDispatch();
  const ca = useSelector(selectChiffreAffaires);
  const nbCommandes = useSelector(selectNombreCommandes);
  const panierMoyen = useSelector(selectPanierMoyen);
  const ruptures = useSelector(selectProduitsEnRupture);

  useEffect(() => {
    dispatch(fetchProduits("_limit=1000"));
    dispatch(fetchToutesCommandes());
  }, [dispatch]);

  return (
    <div className="stack-lg">
      <div className="section-entete">
        <h1>Tableau de bord admin</h1>
        <div className="form-actions">
          <Link to="/admin/produits" className="btn">
            Gérer les produits
          </Link>
          <Link to="/admin/commandes" className="btn btn-secondaire">
            Gérer les commandes
          </Link>
        </div>
      </div>

      <div className="stats-grille">
        <div className="stat-carte">
          <span className="muted">Chiffre d’affaires</span>
          <strong>{prix(ca)}</strong>
        </div>
        <div className="stat-carte">
          <span className="muted">Commandes</span>
          <strong>{nbCommandes}</strong>
        </div>
        <div className="stat-carte">
          <span className="muted">Panier moyen</span>
          <strong>{prix(panierMoyen)}</strong>
        </div>
        <div className="stat-carte">
          <span className="muted">Produits en rupture</span>
          <strong className={ruptures > 0 ? "texte-alerte" : ""}>{ruptures}</strong>
        </div>
      </div>
    </div>
  );
}

export function AdminProductsPage() {
  const dispatch = useDispatch();
  const { items, statut, erreur } = useSelector((s) => s.products);
  const [recherche, setRecherche] = useState("");
  const [tri, setTri] = useState({ cle: "id", asc: true });
  const [aSupprimer, setASupprimer] = useState(null);

  useEffect(() => {
    dispatch(fetchProduits("_limit=1000"));
  }, [dispatch]);

  function trierPar(cle) {
    setTri((t) => ({ cle, asc: t.cle === cle ? !t.asc : true }));
  }

  const filtres = items.filter((p) =>
    p.titre.toLowerCase().includes(recherche.trim().toLowerCase())
  );

  const tries = [...filtres].sort((a, b) => {
    const valA = a[tri.cle];
    const valB = b[tri.cle];
    if (valA < valB) return tri.asc ? -1 : 1;
    if (valA > valB) return tri.asc ? 1 : -1;
    return 0;
  });

  async function confirmerSuppression() {
    const r = await dispatch(supprimerProduit(aSupprimer.id));
    if (!r.error) {
      dispatch(afficherToast({ message: "Produit supprimé" }));
    }
    setASupprimer(null);
  }

  return (
    <div className="stack">
      <div className="section-entete">
        <h1>Gestion des produits ({filtres.length})</h1>
        <Link to="/admin/produits/nouveau" className="btn">
          + Nouveau produit
        </Link>
      </div>

      <div className="filtres">
        <input
          placeholder="Rechercher un produit…"
          aria-label="Rechercher un produit"
          value={recherche}
          onChange={(e) => setRecherche(e.target.value)}
        />
        <Link to="/admin" className="btn btn-secondaire">
          ← Tableau de bord
        </Link>
      </div>

      {statut === "loading" ? (
        <p>Chargement…</p>
      ) : statut === "failed" ? (
        <p role="alert" className="erreur">{erreur}</p>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>
                  <button type="button" className="btn-tri" onClick={() => trierPar("id")}>
                    ID
                  </button>
                </th>
                <th>
                  <button type="button" className="btn-tri" onClick={() => trierPar("titre")}>
                    Titre
                  </button>
                </th>
                <th>Catégorie</th>
                <th>
                  <button type="button" className="btn-tri" onClick={() => trierPar("prix")}>
                    Prix
                  </button>
                </th>
                <th>
                  <button type="button" className="btn-tri" onClick={() => trierPar("stock")}>
                    Stock
                  </button>
                </th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {tries.map((p) => (
                <tr key={p.id}>
                  <td>{p.id}</td>
                  <td>{p.titre}</td>
                  <td>{nomCategorie(p.categoryId)}</td>
                  <td>{prix(p.prix)}</td>
                  <td className={p.stock < 5 ? "texte-alerte gras" : ""}>{p.stock}</td>
                  <td className="table-actions">
                    <Link to={`/admin/produits/${p.id}`} className="btn btn-secondaire">
                      Modifier
                    </Link>
                    <button
                      type="button"
                      className="btn-danger"
                      onClick={() => setASupprimer(p)}
                    >
                      Supprimer
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <ConfirmModal
        ouverte={Boolean(aSupprimer)}
        message={`Supprimer définitivement « ${aSupprimer?.titre} » ?`}
        onAnnuler={() => setASupprimer(null)}
        onConfirmer={confirmerSuppression}
      />
    </div>
  );
}

export function AdminProductFormPage() {
  const { id } = useParams();
  const estEdition = Boolean(id);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { produit, statut } = useSelector((s) => s.products);

  const [form, setForm] = useState({
    titre: "",
    description: "",
    categoryId: 1,
    prixMad: "",
    stock: "0",
    image: "",
  });
  const [erreur, setErreur] = useState("");
  const [envoi, setEnvoi] = useState(false);

  useEffect(() => {
    if (estEdition) dispatch(fetchProduit(id));
  }, [dispatch, estEdition, id]);

  useEffect(() => {
    if (estEdition && produit?.id === Number(id)) {
      setForm({
        titre: produit.titre,
        description: produit.description ?? "",
        categoryId: produit.categoryId,
        prixMad: (produit.prix / 100).toFixed(2).replace(".", ","),
        stock: String(produit.stock),
        image: produit.images?.[0] ?? "",
      });
    }
  }, [estEdition, id, produit]);

  async function sauvegarder(e) {
    e.preventDefault();
    setErreur("");

    const titre = form.titre.trim();
    const prixNombre = Number(form.prixMad.replace(",", "."));
    const stockNombre = Number(form.stock);

    if (!titre) return setErreur("Le titre est obligatoire.");
    if (!Number.isFinite(prixNombre) || prixNombre <= 0) {
      return setErreur("Le prix doit être supérieur à 0.");
    }
    if (!Number.isInteger(stockNombre) || stockNombre < 0) {
      return setErreur("Le stock doit être un entier positif ou nul.");
    }

    const donnees = {
      titre,
      description: form.description.trim() || "Fait à la main par la coopérative.",
      categoryId: Number(form.categoryId),
      prix: Math.round(prixNombre * 100), // conversion dirhams → centimes
      stock: stockNombre,
      images: [form.image.trim() || `https://picsum.photos/seed/${Date.now()}/600/600`],
      note: estEdition ? produit.note : 4,
      nbAvis: estEdition ? produit.nbAvis : 0,
    };

    setEnvoi(true);
    const r = await dispatch(
      estEdition ? modifierProduit({ id: Number(id), ...donnees }) : creerProduit(donnees)
    );
    setEnvoi(false);

    if (r.error) {
      setErreur(r.error.message);
    } else {
      dispatch(
        afficherToast({ message: estEdition ? "Produit modifié" : "Produit créé" })
      );
      navigate("/admin/produits");
    }
  }

  if (estEdition && statut === "loading") return <p>Chargement…</p>;

  return (
    <form className="formulaire carte-form" onSubmit={sauvegarder}>
      <h1>{estEdition ? "Modifier le produit" : "Nouveau produit"}</h1>

      <label className="champ">
        <span>Titre</span>
        <input
          value={form.titre}
          onChange={(e) => setForm({ ...form, titre: e.target.value })}
          required
        />
      </label>

      <label className="champ">
        <span>Description</span>
        <textarea
          rows="3"
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
        />
      </label>

      <label className="champ">
        <span>Catégorie</span>
        <select
          value={form.categoryId}
          onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
        >
          {CATEGORIES.map((c) => (
            <option key={c.id} value={c.id}>
              {c.nom}
            </option>
          ))}
        </select>
      </label>

      <label className="champ">
        <span>Prix (MAD)</span>
        <input
          placeholder="249,90"
          value={form.prixMad}
          onChange={(e) => setForm({ ...form, prixMad: e.target.value })}
          required
        />
      </label>

      <label className="champ">
        <span>Stock</span>
        <input
          type="number"
          min="0"
          step="1"
          value={form.stock}
          onChange={(e) => setForm({ ...form, stock: e.target.value })}
          required
        />
      </label>

      <label className="champ">
        <span>URL de l’image (optionnel)</span>
        <input
          placeholder="https://picsum.photos/seed/..."
          value={form.image}
          onChange={(e) => setForm({ ...form, image: e.target.value })}
        />
      </label>

      {erreur && <p role="alert" className="erreur">{erreur}</p>}

      <div className="form-actions">
        <Link to="/admin/produits" className="btn btn-secondaire">
          Annuler
        </Link>
        <button type="submit" disabled={envoi}>
          {envoi ? "Enregistrement…" : estEdition ? "Enregistrer" : "Créer"}
        </button>
      </div>
    </form>
  );
}

export function AdminOrdersPage() {
  const dispatch = useDispatch();
  const { items, statut, erreur } = useSelector((s) => s.orders);
  const [filtreStatut, setFiltreStatut] = useState("");

  useEffect(() => {
    dispatch(fetchToutesCommandes());
  }, [dispatch]);

  const commandes = filtreStatut
    ? items.filter((o) => o.statut === filtreStatut)
    : items;

  async function modifierStatut(commande, nouveauStatut) {
    const r = await dispatch(changerStatutCommande({ commande, statut: nouveauStatut }));
    if (!r.error) {
      dispatch(
        afficherToast({
          message:
            nouveauStatut === "annulee"
              ? "Commande annulée et stock restauré"
              : "Statut mis à jour",
        })
      );
    }
  }

  return (
    <div className="stack">
      <div className="section-entete">
        <h1>Gestion des commandes ({commandes.length})</h1>
        <Link to="/admin" className="btn btn-secondaire">
          ← Tableau de bord
        </Link>
      </div>

      <div className="filtres">
        <select
          aria-label="Filtrer par statut"
          value={filtreStatut}
          onChange={(e) => setFiltreStatut(e.target.value)}
        >
          <option value="">Tous les statuts</option>
          {Object.entries(STATUTS_COMMANDE).map(([cle, info]) => (
            <option key={cle} value={cle}>
              {info.label}
            </option>
          ))}
        </select>
      </div>

      {statut === "loading" ? (
        <p>Chargement…</p>
      ) : statut === "failed" ? (
        <p role="alert" className="erreur">{erreur}</p>
      ) : commandes.length === 0 ? (
        <p className="muted">Aucune commande à afficher.</p>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>N°</th>
                <th>Date</th>
                <th>Client</th>
                <th>Articles</th>
                <th>Total</th>
                <th>Statut</th>
              </tr>
            </thead>
            <tbody>
              {commandes.map((o) => (
                <tr key={o.id}>
                  <td>#{o.id}</td>
                  <td>{new Date(o.creeLe).toLocaleDateString("fr-MA")}</td>
                  <td>{o.adresse?.nom ?? `Client #${o.userId}`}</td>
                  <td>{o.items.reduce((n, i) => n + i.quantite, 0)}</td>
                  <td>{prix(o.total)}</td>
                  <td>
                    <select
                      aria-label={`Statut commande ${o.id}`}
                      value={o.statut}
                      onChange={(e) => modifierStatut(o, e.target.value)}
                    >
                      {Object.entries(STATUTS_COMMANDE).map(([cle, info]) => (
                        <option key={cle} value={cle}>
                          {info.label}
                        </option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
