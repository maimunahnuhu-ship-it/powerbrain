import type { Metadata } from "next";
import { exigerMembre } from "@/lib/auth";
import { construireExport, nomDuZip } from "@/lib/export";
import { ApercuExport } from "./apercu";

export const metadata: Metadata = { title: "Exporter" };

/** E10 Exporter (docs/ecrans.md, brief M10) : aperçu, puis téléchargement du .zip. */
export default async function PageExport() {
  const profil = await exigerMembre();
  const dossiers = await construireExport(profil);
  const date = new Date().toLocaleDateString("en-CA", { timeZone: "Europe/Paris" });
  const admin = profil.role === "admin";

  return (
    <main className="page stack" aria-labelledby="titre">
      <div className="stack-sm" style={{ gap: 4 }}>
        <span className="eyebrow">Export compatible Obsidian et IA</span>
        <h1 className="page-title" id="titre">
          Exporter mon cerveau
        </h1>
        <p className="muted" style={{ margin: 0, maxWidth: 760 }}>
          Un fichier .zip de fichiers Markdown : un dossier par équipe, un fichier .md par fiche, et les liens au format{" "}
          <code>[[NomÉquipe/Titre]]</code>. Ouvre-le dans Obsidian, ou donne-le à ton IA (Claude, ChatGPT…).
          {!admin && ` Tu exportes les fiches de ton équipe (${profil.equipe ?? ""}).`}
        </p>
      </div>
      <ApercuExport
        admin={admin}
        nomZip={nomDuZip(profil.organisation ?? "PowerBrain", date)}
        dossiers={dossiers.map((d) => ({
          idEquipe: d.idEquipe,
          nomEquipe: d.nomEquipe,
          dossier: d.dossier,
          liens: d.liens,
          fichiers: d.fichiers.map((f) => f.nom),
          // Un exemple de fichier par équipe : celui qui a des liens, si possible
          exemple: (d.fichiers.find((f) => !f.contenu.includes("_Aucune fiche reliée._")) ?? d.fichiers[0])?.contenu ?? "",
          nomExemple: (d.fichiers.find((f) => !f.contenu.includes("_Aucune fiche reliée._")) ?? d.fichiers[0])?.nom ?? "",
        }))}
      />
    </main>
  );
}
