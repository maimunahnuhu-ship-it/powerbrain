"use client";

import { useEffect, useRef } from "react";

/**
 * Fenêtre de confirmation (design-system § 8.4) : voile, carte de verre, Échap ou clic à côté pour fermer.
 * Le focus va dans la fenêtre à l'ouverture et revient au bouton d'origine à la fermeture.
 */
export function Fenetre({
  titre,
  danger = false,
  onFermer,
  children,
  actions,
}: {
  titre: string;
  danger?: boolean;
  onFermer: () => void;
  children: React.ReactNode;
  actions: React.ReactNode;
}) {
  const carte = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const avant = document.activeElement as HTMLElement | null;
    const premier = carte.current?.querySelector<HTMLElement>("select, input, textarea, [data-autofocus], button");
    premier?.focus();
    const touche = (e: KeyboardEvent) => {
      if (e.key === "Escape") onFermer();
    };
    document.addEventListener("keydown", touche);
    return () => {
      document.removeEventListener("keydown", touche);
      avant?.focus?.();
    };
  }, [onFermer]);

  return (
    <div
      className="modal-backdrop"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onFermer();
      }}
    >
      <div ref={carte} className={`modal${danger ? " danger" : ""}`} role="dialog" aria-modal="true" aria-labelledby="fenetre-titre">
        <h2 id="fenetre-titre">{titre}</h2>
        <div className="modal-body">{children}</div>
        <div className="actions">{actions}</div>
      </div>
    </div>
  );
}
