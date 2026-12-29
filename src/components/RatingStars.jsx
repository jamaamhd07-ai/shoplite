// Affiche la note sur 5 étoiles (pleines, demie, vides)
export default function RatingStars({ note = 0, nbAvis }) {
  const etoiles = [1, 2, 3, 4, 5].map((n) => {
    if (note >= n) return "★";
    if (note >= n - 0.5) return "⯪";
    return "☆";
  });

  return (
    <span className="etoiles" aria-label={`Note ${note} sur 5`}>
      <span aria-hidden="true">{etoiles.join("")}</span>{" "}
      <span className="muted">
        {note}
        {nbAvis !== undefined ? ` (${nbAvis})` : ""}
      </span>
    </span>
  );
}
