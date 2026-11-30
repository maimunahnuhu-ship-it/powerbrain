import { exigerMembre } from "@/lib/auth";
import { fichesVisibles } from "@/lib/fiches";
import { BarreLaterale } from "@/components/fiches/barre-laterale";

/** Pages des fiches : la barre latérale à gauche (en haut, repliée, sur tablette et mobile), la page à droite. */
export default async function LayoutFiches({ children }: LayoutProps<"/fiches">) {
  const profil = await exigerMembre();
  const { equipes, fiches } = await fichesVisibles(profil);
  return (
    <div className="layout-sidebar">
      <BarreLaterale
        admin={profil.role === "admin"}
        equipes={equipes}
        fiches={fiches.map((f) => ({ id: f.id, titre: f.titre, tags: f.tags, idEquipe: f.idEquipe }))}
      />
      {children}
    </div>
  );
}
