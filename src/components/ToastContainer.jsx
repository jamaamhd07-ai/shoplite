import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { retirerToast } from "../features/uiSlice";

function ToastItem({ toast }) {
  const dispatch = useDispatch();

  useEffect(() => {
    const timer = setTimeout(() => dispatch(retirerToast(toast.id)), 3000);
    return () => clearTimeout(timer);
  }, [dispatch, toast.id]);

  return (
    <div className={`toast toast-${toast.type}`} role="status">
      <span>{toast.message}</span>
      <button
        type="button"
        className="btn-icone"
        aria-label="Fermer la notification"
        onClick={() => dispatch(retirerToast(toast.id))}
      >
        ×
      </button>
    </div>
  );
}

export default function ToastContainer() {
  const toasts = useSelector((s) => s.ui.toasts);
  if (!toasts.length) return null;
  return (
    <div className="toast-container" aria-live="polite">
      {toasts.map((t) => (
        <ToastItem key={t.id} toast={t} />
      ))}
    </div>
  );
}
