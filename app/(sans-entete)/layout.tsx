import { ThemeToggle } from "@/components/theme-toggle";
import { Logo, NomMarque } from "@/components/logo";

/** Écrans sans en-tête (Connexion, Inscription, Bienvenue) : logo centré, bouton soleil/lune en haut à droite. */
export default function LayoutPublic({ children }: LayoutProps<"/">) {
  return (
    <>
      <ThemeToggle flottant />
      <main className="auth">
        <div style={{ width: "min(460px, 100%)" }}>
          <div className="auth-brand">
            <Logo taille={64} />
            <NomMarque />
          </div>
          {children}
        </div>
      </main>
    </>
  );
}
