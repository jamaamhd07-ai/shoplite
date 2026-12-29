import { useEffect, useRef, useState } from "react";
import { Link, Navigate, Outlet, useLocation, useNavigate, useParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import * as cart from "../features/cartSlice";
import {
  login,
  inscrire,
  deconnecter,
  passerCommande,
  fetchCommandes,
  commanderANouveau,
  STATUTS_COMMANDE,
} from "../features/userSlices";
import { afficherToast } from "../features/uiSlice";
import { prix } from "../app/api";
import ConfirmModal from "../components/ConfirmModal";

export function CartPage() {
  const dispatch = useDispatch();
  const { items, promo } = useSelector((s) => s.cart);
  const st = useSelector(cart.selectSousTotal);
  const liv = useSelector(cart.selectLivraison);
  const remise = useSelector(cart.selectRemise);
  const total = useSelector(cart.selectTotal);
  const [code, setCode] = useState("");
  const [erreur, setErreur] = useState("");
  const [chargementPromo, setChargementPromo] = useState(false);
  const [aSupprimer, setASupprimer] = useState(null);

  if (!items.length) {
    return (
      <div className="etat-bloc">
        <h1>Votre panier est vide</h1>
        <p className="muted">Ajoutez des articles artisanaux pour commencer votre commande.</p>
        <Link to="/produits" className="btn">
          Découvrir nos produits
        </Link>
      </div>
    );
  }

  async function appliquer(e) {
    e.preventDefault();
    if (!code.trim()) return;
    setChargementPromo(true);
    setErreur("");
    const r = await dispatch(cart.appliquerPromo(code));
    setChargementPromo(false);
    if (r.error) setErreur(r.payload ?? r.error.message);
    else setCode("");
  }

  const nbTotal = items.reduce((n, i) => n + i.quantite, 0);

  return (
    <>
      <h1>Mon panier ({nbTotal} article{nbTotal > 1 ? "s" : ""})</h1>
      <div className="panier-layout">
        <div className="panier-liste">
          {items.map((i) => (
            <div key={i.id} className="panier-ligne">
              <div>
                <Link to={`/produits/${i.id}`} className="carte-titre">
                  {i.titre}
                </Link>
                <p className="muted">{prix(i.prix)} / unité</p>
              </div>
              <div className="qte-selecteur">
                <button
                  type="button"
                  className="btn-secondaire"
                  aria-label="Diminuer la quantité"
                  onClick={() =>
                    i.quantite <= 1
                      ? setASupprimer(i)
                      : dispatch(cart.changerQuantite({ id: i.id, quantite: i.quantite - 1 }))
                  }
                >
                  −
                </button>
                <span>{i.quantite}</span>
                <button
                  type="button"
                  className="btn-secondaire"
                  aria-label="Augmenter la quantité"
                  disabled={i.quantite >= i.stock}
                  onClick={() =>
                    dispatch(cart.changerQuantite({ id: i.id, quantite: i.quantite + 1 }))
                  }
                >
                  +
                </button>
              </div>
              <strong>{prix(i.prix * i.quantite)}</strong>
              <button
                type="button"
                className="btn-icone"
                aria-label={`Supprimer ${i.titre}`}
                onClick={() => setASupprimer(i)}
              >
                ×
              </button>
            </div>
          ))}
          <Link to="/produits">← Continuer mes achats</Link>
        </div>

        <aside className="resume-carte">
          <h2>Récapitulatif</h2>
          <div className="ligne-total">
            <span>Sous-total</span>
            <span>{prix(st)}</span>
          </div>
          <div className="ligne-total">
            <span>Livraison</span>
            <span>{liv ? prix(liv) : "Gratuite"}</span>
          </div>
          {remise > 0 && (
            <div className="ligne-total texte-succes">
              <span>
                Remise ({promo.code} −{promo.pourcentage} %){" "}
                <button
                  type="button"
                  className="btn-lien"
                  onClick={() => dispatch(cart.retirerPromo())}
                >
                  Retirer
                </button>
              </span>
              <span>−{prix(remise)}</span>
            </div>
          )}
          {liv > 0 && (
            <p className="muted">Plus que {prix(50000 - st)} pour la livraison gratuite</p>
          )}

          <form className="promo-form" onSubmit={appliquer}>
            <input
              placeholder="Code promo (ex : ETUDIANT10)"
              aria-label="Code promo"
              value={code}
              onChange={(e) => setCode(e.target.value)}
            />
            <button type="submit" disabled={chargementPromo}>
              {chargementPromo ? "…" : "Appliquer"}
            </button>
          </form>
          {erreur && <p role="alert" className="erreur">{erreur}</p>}

          <hr />
          <div className="ligne-total total-final">
            <strong>Total TTC</strong>
            <strong>{prix(total)}</strong>
          </div>
          <Link to="/commande" className="btn btn-large">
            Passer la commande
          </Link>
        </aside>
      </div>

      <ConfirmModal
        ouverte={Boolean(aSupprimer)}
        message={`Supprimer « ${aSupprimer?.titre} » du panier ?`}
        onAnnuler={() => setASupprimer(null)}
        onConfirmer={() => {
          dispatch(cart.retirerDuPanier(aSupprimer.id));
          setASupprimer(null);
        }}
      />
    </>
  );
}

export function ProtectedRoute() {
  const user = useSelector((s) => s.auth.user);
  const location = useLocation();
  return user ? <Outlet /> : <Navigate to="/connexion" replace state={{ from: location.pathname }} />;
}

export function AdminRoute() {
  const dispatch = useDispatch();
  const user = useSelector((s) => s.auth.user);
  const location = useLocation();
  const refuse = Boolean(user && user.role !== "admin");

  useEffect(() => {
    if (refuse) {
      dispatch(afficherToast({ message: "Accès réservé", type: "erreur" }));
    }
  }, [dispatch, refuse]);

  if (!user) return <Navigate to="/connexion" replace state={{ from: location.pathname }} />;
  if (refuse) return <Navigate to="/" replace />;
  return <Outlet />;
}

export function AuthPage({ inscription }) {
  const dispatch = useDispatch();
  const user = useSelector((s) => s.auth.user);
  const from = useLocation().state?.from ?? "/";
  const [erreur, setErreur] = useState("");
  const [envoi, setEnvoi] = useState(false);

  if (user) return <Navigate to={from} replace />;

  async function envoyer(e) {
    e.preventDefault();
    setErreur("");
    const v = Object.fromEntries(new FormData(e.target));
    if (inscription && v.password !== v.confirmation) {
      return setErreur("Les mots de passe diffèrent");
    }
    setEnvoi(true);
    const r = await dispatch((inscription ? inscrire : login)(v));
    setEnvoi(false);
    if (r.error) setErreur(r.error.message);
  }

  return (
    <form className="formulaire carte-form" onSubmit={envoyer}>
      <h1>{inscription ? "Inscription" : "Connexion"}</h1>
      {inscription && <input name="nom" placeholder="Nom complet" required />}
      <input name="email" type="email" placeholder="Email" required />
      <input
        name="password"
        type="password"
        placeholder="Mot de passe (8 caractères min.)"
        minLength="8"
        required
      />
      {inscription && (
        <input name="confirmation" type="password" placeholder="Confirmer le mot de passe" required />
      )}
      {erreur && <p role="alert" className="erreur">{erreur}</p>}
      <button type="submit" disabled={envoi}>
        {envoi ? "Validation…" : inscription ? "Créer mon compte" : "Se connecter"}
      </button>
      <Link to={inscription ? "/connexion" : "/inscription"} state={{ from }}>
        {inscription ? "J’ai déjà un compte" : "Créer un compte"}
      </Link>
    </form>
  );
}

function luhn(n) {
  const c = n.replace(/\s/g, "");
  if (!/^\d{13,19}$/.test(c)) return false;
  return (
    [...c]
      .reverse()
      .reduce((s, d, i) => {
        const x = i % 2 ? d * 2 : +d;
        return s + (x > 9 ? x - 9 : x);
      }, 0) %
      10 ===
    0
  );
}

export function CheckoutPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const vide = useSelector((s) => s.cart.items.length === 0);
  const total = useSelector(cart.selectTotal);
  const items = useSelector((s) => s.cart.items);
  const [etape, setEtape] = useState(1);
  const [v, setV] = useState({
    nom: "",
    adresse: "",
    ville: "Tanger",
    codePostal: "",
    telephone: "",
    mode: "livraison",
    carte: "",
    expiration: "",
    cvv: "",
  });
  const [erreur, setErreur] = useState("");
  const [envoi, setEnvoi] = useState(false);
  const fini = useRef(false);

  if (vide && !fini.current) return <Navigate to="/panier" replace />;

  const champ = (k, label, props) => (
    <label className="champ">
      <span>{label}</span>
      <input value={v[k]} onChange={(e) => setV({ ...v, [k]: e.target.value })} {...props} />
    </label>
  );

  async function suivant(e) {
    e.preventDefault();
    setErreur("");
    if (etape === 2 && v.mode === "carte") {
      if (!luhn(v.carte)) return setErreur("Numéro de carte invalide (vérification Luhn)");
      if (!v.expiration || v.expiration < new Date().toISOString().slice(0, 7)) {
        return setErreur("La date d’expiration doit être future");
      }
      if (!/^\d{3}$/.test(v.cvv)) return setErreur("Le CVV doit contenir 3 chiffres");
    }
    if (etape < 3) return setEtape(etape + 1);

    setEnvoi(true);
    fini.current = true;
    const { carte, expiration, cvv, ...adresse } = v; // jamais envoyés ni stockés
    const r = await dispatch(passerCommande(adresse));
    if (r.error) {
      fini.current = false;
      setEnvoi(false);
      setErreur(r.error.message);
      dispatch(afficherToast({ message: r.error.message, type: "erreur" }));
    } else {
      navigate(`/commande/confirmation/${r.payload.id}`, { replace: true });
    }
  }

  const etapes = ["Livraison", "Paiement", "Vérification"];

  return (
    <>
      <h1>Tunnel de commande</h1>
      <ol className="stepper">
        {etapes.map((nom, i) => (
          <li key={nom} className={i + 1 === etape ? "actif" : i + 1 < etape ? "fait" : ""}>
            <span>{i + 1}</span> {nom}
          </li>
        ))}
      </ol>

      <div className="panier-layout">
        <form className="formulaire carte-form" onSubmit={suivant}>
          <h2>
            Étape {etape}/3 : {etapes[etape - 1]}
          </h2>
          {etape === 1 && (
            <>
              {champ("nom", "Nom complet", { required: true })}
              {champ("adresse", "Adresse", { required: true })}
              <label className="champ">
                <span>Ville</span>
                <select value={v.ville} onChange={(e) => setV({ ...v, ville: e.target.value })}>
                  {["Tanger", "Tétouan", "Rabat", "Casablanca", "Fès", "Marrakech"].map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
              </label>
              {champ("codePostal", "Code postal (5 chiffres)", {
                pattern: "\\d{5}",
                placeholder: "90000",
                required: true,
              })}
              {champ("telephone", "Téléphone (06XXXXXXXX)", {
                pattern: "0[5-7]\\d{8}",
                placeholder: "0612345678",
                required: true,
              })}
            </>
          )}

          {etape === 2 && (
            <>
              <label className="champ">
                <span>Mode de paiement</span>
                <select value={v.mode} onChange={(e) => setV({ ...v, mode: e.target.value })}>
                  <option value="livraison">Paiement à la livraison</option>
                  <option value="carte">Carte bancaire (simulé)</option>
                </select>
              </label>
              {v.mode === "carte" && (
                <>
                  {champ("carte", "Numéro de carte", { placeholder: "4242 4242 4242 4242", required: true })}
                  {champ("expiration", "Date d’expiration", { type: "month", required: true })}
                  {champ("cvv", "CVV (3 chiffres)", { placeholder: "123", required: true })}
                  <p className="muted">Paiement simulé : aucune donnée bancaire n’est enregistrée.</p>
                </>
              )}
            </>
          )}

          {etape === 3 && (
            <>
              <p>
                <strong>Livraison :</strong> {v.nom}, {v.adresse}, {v.codePostal} {v.ville} ({v.telephone})
              </p>
              <p>
                <strong>Paiement :</strong>{" "}
                {v.mode === "carte" ? "Carte bancaire (simulée)" : "À la livraison"}
              </p>
            </>
          )}

          {erreur && <p role="alert" className="erreur">{erreur}</p>}
          <div className="form-actions">
            {etape > 1 && (
              <button type="button" className="btn-secondaire" onClick={() => setEtape(etape - 1)}>
                ← Retour
              </button>
            )}
            <button type="submit" disabled={envoi}>
              {etape === 3 ? (envoi ? "Validation…" : "Confirmer la commande") : "Continuer →"}
            </button>
          </div>
        </form>

        <aside className="resume-carte">
          <h2>Votre commande</h2>
          {items.map((i) => (
            <div key={i.id} className="ligne-total">
              <span>
                {i.titre} × {i.quantite}
              </span>
              <span>{prix(i.prix * i.quantite)}</span>
            </div>
          ))}
          <hr />
          <div className="ligne-total total-final">
            <strong>Total</strong>
            <strong>{prix(total)}</strong>
          </div>
        </aside>
      </div>
    </>
  );
}

export function ConfirmationPage() {
  const { id } = useParams();
  return (
    <div className="etat-bloc">
      <h1>Commande n° {id} confirmée</h1>
      <p className="muted">Merci pour votre achat auprès de notre coopérative d’artisans.</p>
      <div className="form-actions">
        <Link to="/compte/commandes" className="btn">
          Voir mes commandes
        </Link>
        <Link to="/produits" className="btn btn-secondaire">
          Retour au catalogue
        </Link>
      </div>
    </div>
  );
}

export function AccountPage() {
  const dispatch = useDispatch();
  const user = useSelector((s) => s.auth.user);
  return (
    <div className="carte-form">
      <h1>Mon compte</h1>
      <p>
        <strong>Nom :</strong> {user?.nom}
      </p>
      <p>
        <strong>Email :</strong> {user?.email}
      </p>
      <div className="form-actions">
        <Link to="/compte/commandes" className="btn">
          Mes commandes
        </Link>
        {user?.role === "admin" && (
          <Link to="/admin" className="btn btn-secondaire">
            Espace admin
          </Link>
        )}
        <button type="button" className="btn-danger" onClick={() => dispatch(deconnecter())}>
          Déconnexion
        </button>
      </div>
    </div>
  );
}

export function OrdersPage() {
  const dispatch = useDispatch();
  const id = useSelector((s) => s.auth.user?.id);
  const { items, statut } = useSelector((s) => s.orders);

  useEffect(() => {
    if (id) dispatch(fetchCommandes(id));
  }, [dispatch, id]);

  const commandes = items.filter((o) => o.userId === id);

  async function reCommander(commande) {
    const r = await dispatch(commanderANouveau(commande.items));
    if (!r.error) {
      dispatch(
        afficherToast({
          message:
            r.payload > 0
              ? `${r.payload} article(s) remis dans le panier`
              : "Aucun article disponible en stock",
          type: r.payload > 0 ? "succes" : "erreur",
        })
      );
    }
  }

  return (
    <>
      <h1>Mes commandes</h1>
      {statut === "loading" ? (
        <p>Chargement…</p>
      ) : commandes.length === 0 ? (
        <div className="etat-bloc">
          <p>Vous n’avez pas encore passé de commande.</p>
          <Link to="/produits" className="btn">
            Découvrir le catalogue
          </Link>
        </div>
      ) : (
        <div className="stack">
          {commandes.map((o) => {
            const info = STATUTS_COMMANDE[o.statut] ?? { label: o.statut, couleur: "gris" };
            return (
              <details key={o.id} className="commande-carte">
                <summary className="commande-resume">
                  <strong>Commande n° {o.id}</strong>
                  <span className="muted">
                    {new Date(o.creeLe).toLocaleDateString("fr-MA")}
                  </span>
                  <span className={`statut statut-${info.couleur}`}>{info.label}</span>
                  <strong>{prix(o.total)}</strong>
                </summary>
                <div className="commande-detail">
                  <ul>
                    {o.items.map((i) => (
                      <li key={i.productId}>
                        {i.titre} × {i.quantite} — {prix(i.prix * i.quantite)}
                      </li>
                    ))}
                  </ul>
                  <button
                    type="button"
                    className="btn-secondaire"
                    onClick={() => reCommander(o)}
                  >
                    Commander à nouveau
                  </button>
                </div>
              </details>
            );
          })}
        </div>
      )}
    </>
  );
}
