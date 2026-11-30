/**
 * Logo PowerBrain (design-system.md § 7.1) : hémisphère gauche en plis (violet), droit en circuits (cyan).
 * Couleurs : uniquement des tokens, pour suivre le mode clair / sombre.
 */
export function Logo({ taille = 46 }: { taille?: number }) {
  return (
    <svg width={taille} height={taille} viewBox="0 0 48 48" aria-hidden="true">
      <path
        d="M23 9C20 5 14 5 12 9C8 9 5 13 6 17C3 19 3 24 6 26C5 30 8 34 12 34C13 38 18 40 22 38C22.7 37.6 23 37 23 36Z"
        style={{ fill: "color-mix(in srgb, var(--violet-deep) 14%, transparent)", stroke: "var(--violet)" }}
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="M25 9C28 5 34 5 36 9C40 9 43 13 42 17C45 19 45 24 42 26C43 30 40 34 36 34C35 38 30 40 26 38C25.3 37.6 25 37 25 36Z"
        style={{ fill: "color-mix(in srgb, var(--cyan) 12%, transparent)", stroke: "var(--cyan)" }}
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="M13 10C14 13 17 14 20 13M7 18C10 18 12 20 12 23M8 27C11 26 14 27 15 30M13 34C14 31 17 30 20 31M17 18C19 19 20 21 19 24"
        fill="none"
        style={{ stroke: "var(--violet)" }}
        strokeWidth="1.3"
        strokeLinecap="round"
      />
      <path
        d="M25 15H31L34 18M25 22H36M25 30H30L33 27M29 36V33"
        fill="none"
        style={{ stroke: "var(--cyan)" }}
        strokeWidth="1.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="35" cy="18.8" r="1.9" style={{ fill: "var(--green)" }} />
      <circle cx="37.5" cy="22" r="1.9" style={{ fill: "var(--cyan)" }} />
      <circle cx="34" cy="26" r="1.9" style={{ fill: "var(--green)" }} />
      <circle cx="29" cy="32" r="1.6" style={{ fill: "var(--cyan)" }} />
    </svg>
  );
}

/** Nom POWERBRAIN et sous-titre. */
export function NomMarque({ sousTitre = true }: { sousTitre?: boolean }) {
  return (
    <span className="brand-text">
      <span className="brand-name">
        POWER<b>BRAIN</b>
      </span>
      {sousTitre && <span className="brand-sub">SYSTÈME NEURONAL DE SAVOIR</span>}
    </span>
  );
}
