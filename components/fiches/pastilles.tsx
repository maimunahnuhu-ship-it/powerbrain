import { SOURCE_INFO, couleurEquipe, couleurTag, halo, type Source } from "@/lib/fiches-regles";

/** Pastille de tag, avec le point de sa couleur (calculée depuis le nom). */
export function PastilleTag({ nom, onRetirer }: { nom: string; onRetirer?: () => void }) {
  const c = couleurTag(nom);
  return (
    <span className="tag">
      <span className="dot" style={{ background: c, boxShadow: halo(c) }} aria-hidden="true" />
      {nom}
      {onRetirer && (
        <button type="button" onClick={onRetirer} aria-label={`Retirer le tag ${nom}`}>
          ×
        </button>
      )}
    </span>
  );
}

/** Badge de source (design-system § 8.6). */
export function BadgeSource({ source }: { source: Source }) {
  const i = SOURCE_INFO[source];
  return <span className={`badge badge-src-${i.classe}`}>{i.libelle}</span>;
}

/** Point de la couleur du lobe d'une équipe. */
export function PointEquipe({ idEquipe }: { idEquipe: number }) {
  const c = couleurEquipe(idEquipe);
  return <span className="dot" style={{ background: c, boxShadow: halo(c) }} aria-hidden="true" />;
}

/** Date en français : « 3 décembre 2026 ». */
export function dateFr(iso: string): string {
  return new Date(iso).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Paris" });
}
