/**
 * Affiché tout de suite quand on change de page, le temps que le serveur prépare la suivante
 * (l'en-tête reste en place). Sans lui, le clic semble ne rien faire pendant le chargement.
 */
export default function Chargement() {
  return (
    <main className="page" aria-busy="true">
      <p className="muted" role="status" style={{ margin: 0 }}>
        Chargement…
      </p>
    </main>
  );
}
