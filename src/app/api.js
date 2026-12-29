export async function requete(chemin, options = {}) {
  const res = await fetch("http://localhost:3001" + chemin, {
    headers: { "Content-Type": "application/json" }, ...options,
  });
  if (!res.ok) throw new Error(`Erreur ${res.status}`);
  return { donnees: await res.json(), total: Number(res.headers.get("X-Total-Count")) };
}
export const prix = (c) =>
  new Intl.NumberFormat("fr-MA", { style: "currency", currency: "MAD" }).format(c / 100);
