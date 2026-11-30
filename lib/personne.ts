/**
 * Règles d'affichage d'une personne (docs/ecrans.md § 0, « Nom affiché » et « Avatar »).
 * Fonctions pures : utilisables côté serveur comme dans le navigateur.
 */

export type Nommable = {
  firstname: string | null;
  lastname: string | null;
  email: string;
};

/** Prénom + Nom s'ils sont remplis ; sinon l'e-mail. */
export function nomAffiche(p: Nommable): string {
  const nom = `${(p.firstname ?? "").trim()} ${(p.lastname ?? "").trim()}`.trim();
  return nom || p.email;
}

/** Initiales du prénom et du nom ; sinon la première lettre de l'e-mail. */
export function initiales(p: Nommable): string {
  const prenom = (p.firstname ?? "").trim();
  const nom = (p.lastname ?? "").trim();
  if (prenom || nom) return ((prenom[0] ?? "") + (nom[0] ?? "")).toUpperCase();
  return (p.email[0] ?? "?").toUpperCase();
}

export function libelleRole(role: string): string {
  return role === "admin" ? "Admin" : "Membre";
}
