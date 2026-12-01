import type { Metadata } from "next";
import { exigerMembre } from "@/lib/auth";
import { donneesCerveau } from "@/lib/cerveau";
import { TableauDeBord } from "@/components/cerveau/tableau-de-bord";

export const metadata: Metadata = { title: "Dashboard" };

/**
 * E4 Dashboard (Lot 4) : le cerveau 3D au centre, les chiffres à gauche, l'activité à droite.
 * Référence : docs/maquette-dashboard.html (maquette validée) et prototype/dashboard.html.
 */
export default async function PageDashboard() {
  const profil = await exigerMembre();
  const donnees = await donneesCerveau(profil);
  return <TableauDeBord donnees={donnees} />;
}
