import { NextResponse, type NextRequest } from "next/server";
import { lireProfil } from "@/lib/auth";
import { construireExport, fichiersDuZip, nomDuZip } from "@/lib/export";
import { creerZip } from "@/lib/zip";

/**
 * Téléchargement du .zip de l'export (Lot 6). « ?equipe=id » limite l'export à une équipe (admin).
 * Le .zip est fabriqué ici, sur le serveur, à partir des seules fiches que la personne peut voir.
 */
export async function GET(request: NextRequest) {
  const profil = await lireProfil();
  const url = request.nextUrl.clone();
  url.search = "";
  if (!profil) {
    url.pathname = "/connexion";
    return NextResponse.redirect(url);
  }
  if (!profil.idOrganisation) {
    url.pathname = "/bienvenue";
    return NextResponse.redirect(url);
  }

  let dossiers = await construireExport(profil);
  const equipe = request.nextUrl.searchParams.get("equipe");
  if (equipe) {
    // Un membre ne voit de toute façon que son équipe ; une équipe invisible ne donne aucun dossier.
    dossiers = dossiers.filter((d) => String(d.idEquipe) === equipe);
  }

  const maintenant = new Date();
  const date = maintenant.toLocaleDateString("en-CA", { timeZone: "Europe/Paris" });
  const organisation = profil.organisation ?? "PowerBrain";
  const zip = creerZip(fichiersDuZip(organisation, dossiers, date), maintenant);
  const nom = nomDuZip(organisation, date);
  const nomAscii = nom.normalize("NFD").replace(/[^\x20-\x7e]/g, "").replace(/"/g, "");

  return new NextResponse(new Blob([zip.buffer as ArrayBuffer], { type: "application/zip" }), {
    headers: {
      "Content-Type": "application/zip",
      "Content-Disposition": `attachment; filename="${nomAscii}"; filename*=UTF-8''${encodeURIComponent(nom)}`,
      // Fichier personnel : jamais gardé en cache par un intermédiaire
      "Cache-Control": "private, no-store",
    },
  });
}
