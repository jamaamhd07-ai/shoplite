import { useEffect } from "react";

// Boîte de confirmation simple et accessible (Échap ou clic sur le fond pour annuler)
export default function ConfirmModal({ ouverte, message, onConfirmer, onAnnuler }) {
  useEffect(() => {
    if (!ouverte) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") onAnnuler();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [ouverte, onAnnuler]);

  if (!ouverte) return null;

  return (
    <div className="modal-fond" onClick={onAnnuler}>
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-label="Confirmation"
        onClick={(e) => e.stopPropagation()}
      >
        <p>{message}</p>
        <div className="modal-actions">
          <button type="button" className="btn-secondaire" onClick={onAnnuler}>
            Annuler
          </button>
          <button type="button" className="btn-danger" onClick={onConfirmer}>
            Confirmer
          </button>
        </div>
      </div>
    </div>
  );
}
