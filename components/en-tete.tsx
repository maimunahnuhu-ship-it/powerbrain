"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { seDeconnecter } from "@/app/actions/compte";
import { Logo, NomMarque } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { CLE_VISITE_RELANCER, EVENEMENT_VISITE } from "@/components/visite-guidee";

export type PersonneEnTete = {
  nom: string;
  email: string;
  initiales: string;
  role: "admin" | "membre";
  organisation: string;
};

/**
 * En-tête de l'application (docs/ecrans.md § 0, design-system.md § 7.6, § 8.7 et § 9).
 * Sur mobile, la navigation, la recherche et les boutons passent dans un menu burger ;
 * le bouton soleil/lune et l'avatar restent visibles.
 * Les liens admin ne sont qu'un confort d'affichage : les pages d'administration revérifient le rôle en base.
 */
export function EnTete({ personne }: { personne: PersonneEnTete }) {
  const chemin = usePathname();
  const router = useRouter();
  const [menuOuvert, setMenuOuvert] = useState(false);
  const [burgerOuvert, setBurgerOuvert] = useState(false);
  const zoneAvatar = useRef<HTMLDivElement>(null);
  const recherche = useRef<HTMLInputElement>(null);
  const admin = personne.role === "admin";

  // On referme les menus quand on change de page.
  const [cheminPrecedent, setCheminPrecedent] = useState(chemin);
  if (chemin !== cheminPrecedent) {
    setCheminPrecedent(chemin);
    setMenuOuvert(false);
    setBurgerOuvert(false);
  }

  useEffect(() => {
    const clic = (e: MouseEvent) => {
      if (zoneAvatar.current && !zoneAvatar.current.contains(e.target as Node)) setMenuOuvert(false);
    };
    const touche = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOuvert(false);
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        recherche.current?.focus();
      }
    };
    const effacer = () => {
      if (recherche.current) recherche.current.value = "";
    };
    document.addEventListener("click", clic);
    document.addEventListener("keydown", touche);
    window.addEventListener("pb-recherche-effacer", effacer);
    return () => {
      document.removeEventListener("click", clic);
      document.removeEventListener("keydown", touche);
      window.removeEventListener("pb-recherche-effacer", effacer);
    };
  }, []);

  // Bouton « ? » : relance la visite guidée du Dashboard (depuis une autre page, on y va d'abord).
  const relancerVisite = () => {
    if (chemin === "/dashboard") {
      window.dispatchEvent(new Event(EVENEMENT_VISITE));
      return;
    }
    try {
      sessionStorage.setItem(CLE_VISITE_RELANCER, "1");
    } catch {
      /* stockage indisponible */
    }
    router.push("/dashboard");
  };

  const lien = (href: string, libelle: string, classe?: string, visite?: string) => {
    const actif = chemin === href || chemin.startsWith(href + "/");
    return (
      <Link href={href} className={classe} aria-current={actif ? "page" : undefined} data-visite={visite}>
        {libelle}
      </Link>
    );
  };

  return (
    <header className={`pb-header${burgerOuvert ? " open" : ""}`}>
      <Link className="brand" href="/dashboard" aria-label="PowerBrain, retour au Dashboard">
        <Logo taille={40} />
        <NomMarque />
      </Link>
      <span className="org-pill">{personne.organisation}</span>

      <div className="header-menu" id="pb-header-menu">
        <nav className="nav" aria-label="Navigation principale">
          {lien("/dashboard", "Dashboard")}
          {lien("/fiches", "Fiches")}
          {lien("/export", "Exporter")}
          {admin && lien("/admin/equipes", "Équipes", "nav-admin", "admin")}
          {admin && lien("/admin/membres", "Membres", "nav-admin", "admin")}
        </nav>
        <form className="header-search" role="search" action="/fiches">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" style={{ color: "var(--link)" }} strokeWidth="2" aria-hidden="true">
            <circle cx="11" cy="11" r="7" />
            <path d="M21 21l-4-4" />
          </svg>
          <label className="sr-only" htmlFor="pb-search">
            Rechercher dans le cerveau
          </label>
          {/* Sur le Dashboard, chaque lettre tapée illumine les fiches trouvées dans le cerveau ; Entrée ouvre la liste des fiches. */}
          <input
            ref={recherche}
            id="pb-search"
            name="q"
            type="search"
            placeholder="Rechercher une fiche"
            autoComplete="off"
            onChange={(e) => window.dispatchEvent(new CustomEvent("pb-recherche", { detail: e.target.value }))}
          />
          <span className="kbd">Ctrl K</span>
        </form>
        <div className="header-actions" data-visite="ajouter">
          <Link className="btn btn-violet" href="/fiches/nouvelle?dicter=1">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <rect x="9" y="3" width="6" height="12" rx="3" />
              <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
            </svg>
            Dicter une fiche
          </Link>
          <Link className="btn btn-primary" href="/fiches/nouvelle">
            + Nouvelle fiche
          </Link>
        </div>
        {/* Sur mobile, le bouton « ? » est ici, dans le menu ☰ (la ligne du haut n'a pas la place). */}
        <button type="button" className="aide-menu" onClick={relancerVisite}>
          <span className="aide-rond" aria-hidden="true">
            ?
          </span>
          Revoir la visite guidée
        </button>
      </div>

      {/* Passage à la ligne de l'en-tête sur tablette et petit ordinateur (voir globals.css) */}
      <span className="saut-ligne" aria-hidden="true" />

      <button
        type="button"
        className="theme-toggle bouton-aide"
        onClick={relancerVisite}
        aria-label="Revoir la visite guidée"
        title="Revoir la visite guidée"
      >
        <span aria-hidden="true">?</span>
      </button>
      <ThemeToggle />

      <div className="avatar-wrap" ref={zoneAvatar}>
        <button
          type="button"
          className="avatar"
          aria-haspopup="menu"
          aria-expanded={menuOuvert}
          aria-label={`Menu de ${personne.nom}`}
          onClick={() => setMenuOuvert((o) => !o)}
        >
          {personne.initiales}
        </button>
        <div className={`menu${menuOuvert ? " open" : ""}`} role="menu">
          <div className="menu-head">
            <div style={{ fontWeight: 600, overflowWrap: "anywhere" }}>{personne.nom}</div>
            <div className="help" style={{ overflowWrap: "anywhere" }}>
              {personne.email}
            </div>
            <div style={{ marginTop: 6 }}>
              <span className={`badge badge-${personne.role}`}>{admin ? "Admin" : "Membre"}</span>
            </div>
          </div>
          <Link role="menuitem" href="/profil">
            Mon profil
          </Link>
          <form action={seDeconnecter}>
            <button role="menuitem" type="submit">
              Se déconnecter
            </button>
          </form>
        </div>
      </div>

      <button
        type="button"
        className="burger"
        aria-expanded={burgerOuvert}
        aria-controls="pb-header-menu"
        aria-label={burgerOuvert ? "Fermer le menu" : "Ouvrir le menu"}
        onClick={() => setBurgerOuvert((o) => !o)}
      >
        <span />
        <span />
        <span />
      </button>
    </header>
  );
}
