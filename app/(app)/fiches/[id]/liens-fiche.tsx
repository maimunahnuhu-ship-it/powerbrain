"use client";

import Link from "next/link";
import { useMemo, useState, useSyncExternalStore, useTransition } from "react";
import { relierFiches, retirerLien } from "@/app/actions/liens";
import { Message } from "@/components/message";
import { couleurTag, halo, type Raison } from "@/lib/fiches-regles";

type Mini = { id: number; titre: string };
type Suggestion = { fiche: Mini; raisons: Raison[] };

/* ---- Suggestions masquées : gardées dans le navigateur (localStorage), jamais dans la base ---- */
const CLE = "pb-suggestions-masquees";
const abonnes = new Set<() => void>();
function lireMasquees(): string {
  try {
    return localStorage.getItem(CLE) ?? "{}";
  } catch {
    return "{}";
  }
}
function masquer(idFiche: number, idSuggeree: number) {
  let m: Record<string, number[]> = {};
  try {
    m = JSON.parse(lireMasquees());
  } catch {
    m = {};
  }
  m[idFiche] = [...new Set([...(m[idFiche] ?? []), idSuggeree])];
  try {
    localStorage.setItem(CLE, JSON.stringify(m));
  } catch {
    /* stockage indisponible */
  }
  abonnes.forEach((f) => f());
}
function sAbonner(f: () => void) {
  abonnes.add(f);
  window.addEventListener("storage", f);
  return () => {
    abonnes.delete(f);
    window.removeEventListener("storage", f);
  };
}

/**
 * Lot 3 : Connexions (fiches reliées), « Relier à une fiche… » et Suggestions de liens.
 * Toutes les actions passent par le serveur, qui revérifie les droits.
 */
export function LiensFiche({
  idFiche,
  nomEquipe,
  couleurSynapse,
  modifiable,
  reliees,
  candidates,
  suggestions,
}: {
  idFiche: number;
  nomEquipe: string;
  couleurSynapse: string;
  modifiable: boolean;
  reliees: Mini[];
  candidates: Mini[];
  suggestions: Suggestion[];
}) {
  const [enCours, demarrer] = useTransition();
  const [message, setMessage] = useState<{ type: "success" | "error"; texte: string } | null>(null);
  const [aRetirer, setARetirer] = useState<number | null>(null);
  const [recherche, setRecherche] = useState("");
  const [rechercheOuverte, setRechercheOuverte] = useState(false);
  const brut = useSyncExternalStore(sAbonner, lireMasquees, () => "{}");
  const masquees = useMemo(() => {
    try {
      return new Set<number>((JSON.parse(brut) as Record<string, number[]>)[idFiche] ?? []);
    } catch {
      return new Set<number>();
    }
  }, [brut, idFiche]);

  const visibles = suggestions.filter((s) => !masquees.has(s.fiche.id));
  const terme = recherche.trim().toLocaleLowerCase("fr");
  const resultats = terme ? candidates.filter((c) => c.titre.toLocaleLowerCase("fr").includes(terme)).slice(0, 8) : [];

  function agir(action: () => Promise<{ erreur?: string; ok?: string }>) {
    setMessage(null);
    demarrer(async () => {
      const r = await action();
      setMessage(r.erreur ? { type: "error", texte: r.erreur } : { type: "success", texte: r.ok ?? "C'est fait." });
    });
  }
  const relier = (id: number) => agir(() => relierFiches(idFiche, id));
  const retirer = (id: number) => {
    setARetirer(null);
    agir(() => retirerLien(idFiche, id));
  };

  return (
    <div className="deux-colonnes">
      {/* ---------- Connexions ---------- */}
      <section className="panel stack" aria-labelledby="h-connexions">
        <div className="row-between">
          <h2 id="h-connexions" className="titre-bloc">
            Connexions
          </h2>
          <span className="mono help">{reliees.length}</span>
        </div>

        {message && (
          <div aria-live="polite">
            <Message type={message.type}>{message.texte}</Message>
          </div>
        )}

        {reliees.length ? (
          <ul className="liste-liens">
            {reliees.map((n) => (
              <li key={n.id} className="item">
                <span className="syn" style={{ background: couleurSynapse, boxShadow: halo(couleurSynapse, 6) }} aria-hidden="true" />
                <Link className="t" href={`/fiches/${n.id}`}>
                  {n.titre}
                </Link>
                {modifiable &&
                  (aRetirer === n.id ? (
                    <span className="confirmation-legere">
                      <span className="help">Retirer ?</span>
                      <button type="button" className="btn btn-danger btn-sm" disabled={enCours} onClick={() => retirer(n.id)}>
                        Oui
                      </button>
                      <button type="button" className="btn btn-ghost btn-sm" onClick={() => setARetirer(null)}>
                        Non
                      </button>
                    </span>
                  ) : (
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm bouton-icone"
                      aria-label={`Retirer le lien avec « ${n.titre} »`}
                      title="Retirer le lien"
                      disabled={enCours}
                      onClick={() => setARetirer(n.id)}
                    >
                      ✕
                    </button>
                  ))}
              </li>
            ))}
          </ul>
        ) : (
          <Message type="info">Neurone isolé : cette fiche n&apos;est reliée à aucune autre.</Message>
        )}

        {modifiable && (
          <div className="stack-sm" id="relier">
            {!rechercheOuverte ? (
              <button type="button" className="btn btn-dashed" onClick={() => setRechercheOuverte(true)}>
                + Relier à une fiche… <span aria-hidden="true">→</span>
              </button>
            ) : (
              <>
                <label className="label" htmlFor="recherche-lien">
                  Relier à une fiche…
                </label>
                <input
                  className="input"
                  id="recherche-lien"
                  type="search"
                  autoFocus
                  autoComplete="off"
                  placeholder={`Cherche un titre dans l'équipe ${nomEquipe}`}
                  value={recherche}
                  onChange={(e) => setRecherche(e.target.value)}
                />
                {terme && (
                  <ul className="liste-liens" aria-label="Fiches à relier">
                    {resultats.length ? (
                      resultats.map((c) => (
                        <li key={c.id} className="item">
                          <span className="t">{c.titre}</span>
                          <button type="button" className="btn btn-violet btn-sm" disabled={enCours} onClick={() => relier(c.id)}>
                            Relier
                          </button>
                        </li>
                      ))
                    ) : (
                      <li className="help">Aucune fiche non reliée ne correspond dans l&apos;équipe {nomEquipe}.</li>
                    )}
                  </ul>
                )}
                <span className="help">Seules les fiches de la même équipe, pas encore reliées, peuvent être reliées.</span>
              </>
            )}
          </div>
        )}
      </section>

      {/* ---------- Suggestions ---------- */}
      <section className="panel violet stack" aria-labelledby="h-suggestions">
        <div className="row-between">
          <h2 id="h-suggestions" className="titre-bloc">
            Suggestions
          </h2>
          <span className="mono help">{visibles.length}</span>
        </div>
        <p className="help" style={{ margin: 0 }}>
          Calculées à l&apos;affichage, sans IA : même tag, titre cité, ou même url_source. Rien n&apos;est enregistré tant que
          tu ne cliques pas sur ✓.
        </p>
        {visibles.length ? (
          <ul className="liste-liens">
            {visibles.map((s) => (
              <li key={s.fiche.id} className="item sugg">
                <div className="row" style={{ gap: 8, flexWrap: "nowrap" }}>
                  <Link className="t" href={`/fiches/${s.fiche.id}`}>
                    {s.fiche.titre}
                  </Link>
                  {modifiable && (
                    <>
                      <button
                        type="button"
                        className="btn btn-primary btn-sm bouton-icone"
                        aria-label={`Relier à « ${s.fiche.titre} »`}
                        title="Relier"
                        disabled={enCours}
                        onClick={() => relier(s.fiche.id)}
                      >
                        ✓
                      </button>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm bouton-icone"
                        aria-label={`Masquer la suggestion « ${s.fiche.titre} »`}
                        title="Masquer cette suggestion"
                        onClick={() => masquer(idFiche, s.fiche.id)}
                      >
                        ✕
                      </button>
                    </>
                  )}
                </div>
                <div className="row" style={{ gap: 12 }}>
                  {s.raisons.map((r) => (
                    <span key={r.libelle} className="reason">
                      {r.tag ? (
                        <span className="dot" style={{ background: couleurTag(r.tag) }} aria-hidden="true" />
                      ) : (
                        <span aria-hidden="true">↳</span>
                      )}
                      {r.libelle}
                    </span>
                  ))}
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <div className="empty" style={{ padding: 24 }}>
            <span>Aucune suggestion pour l&apos;instant.</span>
            <span className="help">Ajoute des tags, cite le titre d&apos;une autre fiche, ou renseigne une url_source.</span>
          </div>
        )}
      </section>
    </div>
  );
}
