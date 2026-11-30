import Link from "next/link";

/** Page d'attente pour les écrans des lots suivants. */
export function Bientot({ titre, description }: { titre: string; description: string }) {
  return (
    <main className="page-narrow stack" aria-labelledby="titre">
      <div className="stack-sm" style={{ gap: 4 }}>
        <span className="eyebrow">Bientôt</span>
        <h1 className="page-title" id="titre">
          {titre}
        </h1>
      </div>
      <div className="empty">
        <span className="big">Cet écran arrive bientôt</span>
        <span>{description}</span>
        <Link className="btn btn-ghost" href="/dashboard">
          Retour au Dashboard
        </Link>
      </div>
    </main>
  );
}
