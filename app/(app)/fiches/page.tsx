import type { Metadata } from "next";
import Link from "next/link";
import { exigerMembre } from "@/lib/auth";
import { fichesVisibles } from "@/lib/fiches";
import { quand } from "@/lib/fiches-regles";
import { ListeFiches } from "./liste";

export const metadata: Metadata = { title: "Fiches" };

const premier = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

/** E6 Fiches : liste, recherche et filtres (docs/ecrans.md). */
export default async function PageFiches({ searchParams }: PageProps<"/fiches">) {
  const profil = await exigerMembre();
  const sp = await searchParams;
  const { equipes, fiches, nbLiens } = await fichesVisibles(profil);
  const admin = profil.role === "admin";
  const maintenant = new Date(); // après la lecture de la session : calculé à chaque visite

  return (
    <main className="stack" aria-labelledby="titre">
      <div className="row-between">
        <div className="stack-sm" style={{ gap: 4 }}>
          <span className="eyebrow">{admin ? "Toute l'organisation" : `Équipe ${profil.equipe ?? ""}`}</span>
          <h1 className="page-title" id="titre">
            Fiches
          </h1>
        </div>
        <Link className="btn btn-primary" href="/fiches/nouvelle">
          + Nouvelle fiche
        </Link>
      </div>
      <ListeFiches
        admin={admin}
        equipes={equipes}
        fiches={fiches.map((f) => ({ ...f, quand: quand(f.createdAt, maintenant), liens: nbLiens[f.id] ?? 0 }))}
        initial={{
          q: premier(sp.q),
          tag: premier(sp.tag),
          source: premier(sp.source),
          equipe: premier(sp.equipe),
          isolees: premier(sp.isolees) === "1",
        }}
      />
    </main>
  );
}
