import type { Metadata } from "next";
import Link from "next/link";
import { exigerMembre } from "@/lib/auth";
import { initiales, libelleRole, nomAffiche } from "@/lib/personne";

export const metadata: Metadata = { title: "Dashboard" };

/**
 * Dashboard — version simple du Lot 1 : qui je suis, mon rôle, mon organisation, mon équipe.
 * Le vrai Dashboard (cerveau 3D, chiffres, activité) arrive au Lot 4.
 */
export default async function PageDashboard() {
  const profil = await exigerMembre();
  const admin = profil.role === "admin";

  return (
    <main className="page-narrow stack" aria-labelledby="titre">
      <div className="stack-sm" style={{ gap: 4 }}>
        <span className="eyebrow">{admin ? "Vue admin · toute l'organisation" : `Vue membre · équipe ${profil.equipe ?? ""}`}</span>
        <h1 className="page-title" id="titre">
          Cerveau de {profil.organisation}
        </h1>
      </div>

      <section className="panel violet stack" aria-label="Mon compte">
        <div className="row" style={{ gap: 16, flexWrap: "nowrap" }}>
          <span className="avatar lg" style={{ cursor: "default", flexShrink: 0 }} aria-hidden="true">
            {initiales(profil)}
          </span>
          <div className="stack-sm" style={{ gap: 2, minWidth: 0 }}>
            <span style={{ fontFamily: "var(--font-head)", fontSize: 20, fontWeight: 700, overflowWrap: "anywhere" }}>
              {nomAffiche(profil)}
            </span>
            <span className="help" style={{ overflowWrap: "anywhere" }}>
              {profil.email}
            </span>
          </div>
        </div>

        <dl className="grille-infos">
          <div className="tile">
            <dt className="lab">Rôle</dt>
            <dd>
              <span className={`badge badge-${profil.role}`}>{libelleRole(profil.role)}</span>
            </dd>
          </div>
          <div className="tile">
            <dt className="lab">Organisation</dt>
            <dd className="valeur">{profil.organisation}</dd>
          </div>
          <div className="tile">
            <dt className="lab">Équipe</dt>
            <dd className="valeur">{profil.equipe ?? "Aucune équipe"}</dd>
          </div>
        </dl>
      </section>

      <div className="alert alert-info">
        <span className="ico" aria-hidden="true">
          i
        </span>
        <span>
          Le cerveau 3D, les chiffres et l&apos;activité arrivent dans une prochaine version. En attendant, tu peux
          compléter <Link href="/profil">ton profil</Link>.
        </span>
      </div>
    </main>
  );
}
