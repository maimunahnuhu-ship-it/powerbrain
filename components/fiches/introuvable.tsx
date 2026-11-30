import Link from "next/link";

/** Fiche inexistante ou invisible pour la personne (ecrans.md E8, E9). On ne dit pas laquelle des deux. */
export function FicheIntrouvable({ modifier = false }: { modifier?: boolean }) {
  return (
    <main className="stack">
      <div className="empty">
        <h1 className="big" style={{ margin: 0 }}>
          Fiche introuvable
        </h1>
        <span>
          {modifier
            ? "Cette fiche n'existe pas, ou tu n'as pas le droit de la modifier."
            : "Cette fiche n'existe pas, ou elle appartient à une équipe que tu ne vois pas."}
        </span>
        <Link className="btn btn-ghost" href="/fiches">
          Retour aux fiches
        </Link>
      </div>
    </main>
  );
}
