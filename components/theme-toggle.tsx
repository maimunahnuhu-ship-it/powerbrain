"use client";

import { useEffect, useLayoutEffect } from "react";

const CLE = "pb-theme";
type Mode = "light" | "dark";

function modeSauve(): Mode | null {
  try {
    const t = localStorage.getItem(CLE);
    return t === "light" || t === "dark" ? t : null;
  } catch {
    return null;
  }
}
function modeAppareil(): Mode {
  return window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
}

/**
 * Bouton soleil / lune (design-system.md § 10.2).
 * Le soleil s'affiche en mode sombre (« passer en clair »), la lune en mode clair.
 * Les deux icônes sont rendues ; le CSS montre la bonne selon <html data-theme>,
 * donc le serveur et le navigateur affichent la même chose (pas d'écart à l'hydratation).
 */
export function ThemeToggle({ flottant = false }: { flottant?: boolean }) {
  // En développement, React peut retirer l'attribut posé par le script du <head> : on le remet avant l'affichage.
  useLayoutEffect(() => {
    document.documentElement.setAttribute("data-theme", modeSauve() ?? modeAppareil());
  }, []);

  // Tant que la personne n'a pas choisi, on suit le réglage de l'appareil, même s'il change pendant la visite.
  useEffect(() => {
    const mq = window.matchMedia("(prefers-color-scheme: light)");
    const suivre = () => {
      if (!modeSauve()) document.documentElement.setAttribute("data-theme", mq.matches ? "light" : "dark");
    };
    mq.addEventListener("change", suivre);
    return () => mq.removeEventListener("change", suivre);
  }, []);

  function basculer() {
    const actuel = document.documentElement.getAttribute("data-theme") === "light" ? "light" : "dark";
    const suivant: Mode = actuel === "light" ? "dark" : "light";
    document.documentElement.setAttribute("data-theme", suivant);
    try {
      localStorage.setItem(CLE, suivant);
    } catch {
      /* stockage indisponible : le choix vaut pour cette page seulement */
    }
  }

  const bouton = (
    <button
      type="button"
      className="theme-toggle"
      onClick={basculer}
      aria-label="Basculer entre le mode clair et le mode sombre"
      title="Mode clair / sombre"
    >
      <svg className="icone-soleil" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
      </svg>
      <svg className="icone-lune" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" />
      </svg>
    </button>
  );
  return flottant ? <div className="theme-float">{bouton}</div> : bouton;
}
