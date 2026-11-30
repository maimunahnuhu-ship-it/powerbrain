"use client";

import { useEffect, useState } from "react";

/** Messages affichés après une action (paramètre « ?message= » de l'adresse). */
const MESSAGES: Record<string, string> = {
  creee: "Fiche créée. Un nouveau neurone est né dans ton cerveau.",
  modifiee: "Modifications enregistrées.",
  supprimee: "Fiche supprimée, avec ses liens.",
};

/**
 * Notification en bas de l'écran, qui disparaît seule.
 * Le paramètre est retiré de l'adresse pour que le message ne revienne pas au rechargement.
 */
export function Notification() {
  const [texte, setTexte] = useState<string | null>(null);

  useEffect(() => {
    const url = new URL(window.location.href);
    const code = url.searchParams.get("message");
    if (!code) return;
    url.searchParams.delete("message");
    window.history.replaceState(window.history.state, "", url.pathname + url.search + url.hash);
    if (!MESSAGES[code]) return;
    // Lecture d'une valeur du navigateur au chargement (l'adresse) : un seul rendu de plus, voulu.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setTexte(MESSAGES[code]);
    const t = setTimeout(() => setTexte(null), 4200);
    return () => clearTimeout(t);
  }, []);

  if (!texte) return null;
  return (
    <div className="toast-zone" aria-live="polite">
      <div className="alert alert-success toast" role="status">
        <span className="ico" aria-hidden="true">
          ✓
        </span>
        <span>{texte}</span>
      </div>
    </div>
  );
}
