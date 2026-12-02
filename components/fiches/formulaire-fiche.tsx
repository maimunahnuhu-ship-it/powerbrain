"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef, useState } from "react";
import type { EtatFiche } from "@/app/actions/fiches";
import { Message } from "@/components/message";
import {
  LIMITES,
  modeDepuisSource,
  nettoyerTags,
  nombreMots,
  sourceDepuisMode,
  type Mode,
  type Source,
} from "@/lib/fiches-regles";
import { BadgeSource, PastilleTag, PointEquipe } from "./pastilles";
import { MESSAGE_PRET, MESSAGE_RECU, lireFicheExtension } from "@/lib/extension";

/* ---- Dictée du navigateur (Web Speech API), types minimaux ---- */
type ResultatDictee = { isFinal: boolean; 0: { transcript: string } };
type Reconnaissance = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start(): void;
  stop(): void;
  onresult: ((e: { resultIndex: number; results: ArrayLike<ResultatDictee> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
};
type FenetreAvecDictee = Window & {
  SpeechRecognition?: new () => Reconnaissance;
  webkitSpeechRecognition?: new () => Reconnaissance;
};

type Props = {
  action: (etat: EtatFiche, form: FormData) => Promise<EtatFiche>;
  /** Création : l'admin choisit l'équipe. Modification : l'équipe est affichée, jamais modifiable. */
  creation: boolean;
  admin: boolean;
  equipes: { id: number; nom: string }[];
  idEquipe: number;
  tagsConnus: string[];
  initial?: { titre: string; contenu: string; tags: string[]; urlSource: string; source: Source };
  autoDicter?: boolean;
  /** Extension Chrome : le formulaire attend le contenu de la page envoyé par l'extension (rien n'est enregistré). */
  depuisExtension?: boolean;
  annulerHref: string;
};

const MODES: { id: Mode; libelle: string }[] = [
  { id: "ecrire", libelle: "Écrire" },
  { id: "dicter", libelle: "Dicter" },
  { id: "coller", libelle: "Coller" },
];

/** Formulaire d'une fiche (E7 Nouvelle fiche, E9 Modifier). Rien n'est perdu en cas d'erreur : les champs gardent leur valeur. */
export function FormulaireFiche(p: Props) {
  const [etat, action, enCours] = useActionState<EtatFiche, FormData>(p.action, {});
  const [titre, setTitre] = useState(p.initial?.titre ?? "");
  const [contenu, setContenu] = useState(p.initial?.contenu ?? "");
  const [tags, setTags] = useState<string[]>(p.initial?.tags ?? []);
  const [saisieTag, setSaisieTag] = useState("");
  const [url, setUrl] = useState(p.initial?.urlSource ?? "");
  const [equipe, setEquipe] = useState(String(p.idEquipe));
  const [mode, setMode] = useState<Mode>(p.initial ? modeDepuisSource(p.initial.source) : "ecrire");
  const [ecoute, setEcoute] = useState(false);
  const [msgDictee, setMsgDictee] = useState<{ type: "info" | "error"; texte: string } | null>(null);
  const reco = useRef<Reconnaissance | null>(null);
  const modeAvantDictee = useRef<Mode>("ecrire");
  const zoneContenu = useRef<HTMLTextAreaElement>(null);

  const source = sourceDepuisMode(mode, url);
  const nomEquipe = p.equipes.find((e) => String(e.id) === equipe)?.nom ?? "";
  const mots = nombreMots(contenu);

  /* ---- Tags en pastilles ---- */
  function ajouterTag(v: string) {
    const nouveaux = nettoyerTags([...tags, ...v.split(",")]);
    setTags(nouveaux.slice(0, LIMITES.tags));
    setSaisieTag("");
  }

  /* ---- Dictée ---- */
  function arreterDictee() {
    reco.current?.stop();
  }
  function demarrerDictee() {
    const w = window as FenetreAvecDictee;
    const SR = w.SpeechRecognition ?? w.webkitSpeechRecognition;
    if (!SR) {
      setMode(modeAvantDictee.current);
      setMsgDictee({
        type: "error",
        texte: "Ton navigateur ne gère pas la dictée (essaie Chrome ou Edge). Tu peux écrire ton texte à la main.",
      });
      return;
    }
    const r = new SR();
    r.lang = "fr-FR";
    r.continuous = true;
    r.interimResults = true; // le texte s'écrit en direct, puis se corrige
    const base = zoneContenu.current?.value ?? "";
    const debut = base ? base.replace(/\s*$/, " ") : "";
    let definitif = "";
    r.onresult = (e) => {
      let provisoire = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const t = e.results[i][0].transcript;
        if (e.results[i].isFinal) definitif += t;
        else provisoire += t;
      }
      setContenu((debut + definitif + provisoire).replace(/\s{2,}/g, " "));
    };
    r.onerror = (e) => {
      reco.current = null;
      setEcoute(false);
      if (e.error === "no-speech" || e.error === "aborted") return;
      if (!definitif) setMode(modeAvantDictee.current);
      setMsgDictee({
        type: "error",
        texte:
          e.error === "not-allowed" || e.error === "service-not-allowed"
            ? "Le micro n'est pas autorisé. Autorise-le dans ton navigateur, ou écris ton texte à la main."
            : "La dictée n'a pas pu démarrer. Tu peux écrire ton texte à la main.",
      });
    };
    r.onend = () => {
      reco.current = null;
      setEcoute(false);
    };
    try {
      r.start();
      reco.current = r;
      setEcoute(true);
      setMode("dicter");
      setMsgDictee({ type: "info", texte: "Parle : ton texte s'écrit dans le contenu. Clique sur « Arrêter la dictée » quand tu as fini." });
    } catch {
      setMode(modeAvantDictee.current);
      setMsgDictee({ type: "error", texte: "La dictée n'a pas pu démarrer. Tu peux écrire ton texte à la main." });
    }
  }
  function choisirMode(m: Mode) {
    if (m === mode && m !== "dicter") return;
    if (reco.current) arreterDictee();
    setMsgDictee(null);
    if (m === "dicter") {
      modeAvantDictee.current = mode === "dicter" ? "ecrire" : mode;
      demarrerDictee();
      return;
    }
    setMode(m);
    if (m === "coller") setTimeout(() => zoneContenu.current?.focus(), 0);
  }

  // « Dicter » depuis l'en-tête : la dictée démarre à l'ouverture de la page.
  const dejaLancee = useRef(false);
  useEffect(() => {
    if (p.autoDicter && !dejaLancee.current) {
      dejaLancee.current = true;
      const t = setTimeout(() => {
        modeAvantDictee.current = "ecrire";
        demarrerDictee();
      }, 300);
      return () => clearTimeout(t);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => () => reco.current?.stop(), []);

  // Extension Chrome « Envoyer à PowerBrain » : le contenu arrive par un message du navigateur (jamais par l'URL).
  // On n'accepte que les messages de cette même page (même fenêtre, même origine), et seulement la première fiche.
  // Rien n'est enregistré : la personne vérifie, puis clique sur « Enregistrer la fiche ».
  const [msgExtension, setMsgExtension] = useState<{ type: "info" | "error"; texte: string } | null>(
    p.depuisExtension ? { type: "info", texte: "En attente du contenu envoyé par l'extension « Envoyer à PowerBrain »…" } : null,
  );
  useEffect(() => {
    if (!p.depuisExtension) return;
    let recu = false;
    const ecouter = (e: MessageEvent) => {
      if (recu || e.source !== window || e.origin !== window.location.origin) return;
      const fiche = lireFicheExtension(e.data);
      if (!fiche) return;
      recu = true;
      setTitre(fiche.titre);
      setContenu(fiche.contenu);
      setUrl(fiche.urlSource);
      setMode("coller"); // texte venu d'une page web : source « collé », ou « vidéo » si l'url_source est YouTube
      setMsgExtension(
        fiche.avertissement
          ? { type: "error", texte: fiche.avertissement }
          : { type: "info", texte: "Fiche pré-remplie par l'extension : vérifie-la, puis clique sur « Enregistrer la fiche »." },
      );
      window.postMessage({ type: MESSAGE_RECU }, window.location.origin);
    };
    window.addEventListener("message", ecouter);
    window.postMessage({ type: MESSAGE_PRET }, window.location.origin);
    return () => window.removeEventListener("message", ecouter);
  }, [p.depuisExtension]);

  const erreurTitre = etat.champs?.titre;

  return (
    <form
      action={(fd) => {
        if (reco.current) arreterDictee();
        if (saisieTag.trim()) {
          const t = nettoyerTags([...tags, ...saisieTag.split(",")]);
          setTags(t);
          setSaisieTag("");
          fd.set("tags", JSON.stringify(t));
        }
        return action(fd);
      }}
      className="panel stack"
      noValidate
    >
      {etat.erreur && <Message type="error">{etat.erreur}</Message>}
      {msgExtension && <Message type={msgExtension.type}>{msgExtension.texte}</Message>}

      {/* Titre */}
      <div className={`field${erreurTitre ? " has-error" : ""}`}>
        <label htmlFor="titre">
          Titre <span className="req">*</span>
        </label>
        <input
          className="input"
          id="titre"
          name="titre"
          maxLength={LIMITES.titre}
          autoComplete="off"
          placeholder="Une idée = une fiche. Ex. : Objections fréquentes"
          value={titre}
          onChange={(e) => setTitre(e.target.value)}
          aria-invalid={!!erreurTitre}
          aria-describedby={erreurTitre ? "titre-err" : undefined}
          autoFocus={!p.autoDicter}
        />
        <span className="field-error" id="titre-err" role="alert">
          ! {erreurTitre}
          {etat.doublon && (
            <>
              {" "}
              <Link href={`/fiches/${etat.doublon.id}`}>Voir la fiche</Link>
            </>
          )}
        </span>
      </div>

      {/* Équipe */}
      {p.creation && p.admin ? (
        <div className={`field${etat.champs?.equipe ? " has-error" : ""}`}>
          <label htmlFor="equipe">Équipe</label>
          <select className="select" id="equipe" name="equipe" value={equipe} onChange={(e) => setEquipe(e.target.value)}>
            {p.equipes.map((e) => (
              <option key={e.id} value={e.id}>
                {e.nom}
              </option>
            ))}
          </select>
          <span className="help">En tant qu&apos;admin, tu peux créer une fiche dans n&apos;importe quelle équipe.</span>
          <span className="field-error">! {etat.champs?.equipe}</span>
        </div>
      ) : (
        <div className="field">
          <span className="label">Équipe</span>
          <span className="row" style={{ gap: 8 }}>
            <PointEquipe idEquipe={p.idEquipe} />
            {nomEquipe}
            {!p.creation && <span className="help">Une fiche ne change jamais d&apos;équipe.</span>}
          </span>
        </div>
      )}

      {/* Contenu : 3 façons de l'écrire */}
      <div className={`field${etat.champs?.contenu ? " has-error" : ""}`}>
        <div className="row-between">
          <label htmlFor="contenu">Contenu</label>
          <div className="modes-saisie">
            <div className="segmented" role="group" aria-label="Façon de créer la fiche">
              {MODES.map((m) => (
                <button key={m.id} type="button" aria-pressed={mode === m.id} onClick={() => choisirMode(m.id)}>
                  {m.libelle}
                </button>
              ))}
            </div>
            {mode === "dicter" && (
              <button
                type="button"
                className={`btn btn-violet btn-sm${ecoute ? " dictee-active" : ""}`}
                aria-pressed={ecoute}
                onClick={() => (ecoute ? arreterDictee() : demarrerDictee())}
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <rect x="9" y="3" width="6" height="12" rx="3" />
                  <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
                </svg>
                {ecoute ? "Arrêter la dictée" : "Reprendre la dictée"}
              </button>
            )}
          </div>
        </div>
        {msgDictee && <Message type={msgDictee.type}>{msgDictee.texte}</Message>}
        <textarea
          ref={zoneContenu}
          className={`textarea${mode === "coller" ? " grand" : ""}`}
          id="contenu"
          name="contenu"
          value={contenu}
          maxLength={LIMITES.contenu}
          onChange={(e) => setContenu(e.target.value)}
          onPaste={() => {
            // Coller dans une fiche vide en mode « Écrire » : c'est un texte collé.
            if (mode === "ecrire" && !contenu.trim()) setMode("coller");
          }}
          placeholder={
            mode === "coller"
              ? "Colle ici un texte : une conversation avec l'IA, une transcription de vidéo…"
              : mode === "dicter"
                ? "Ton texte dicté s'écrit ici. Tu peux le corriger au clavier."
                : "Écris ton idée ici."
          }
        />
        <div className="row-between">
          <span className="help">{mots > 1 ? `${mots.toLocaleString("fr-FR")} mots` : `${mots} mot`}</span>
          <span className="source-auto">
            Source enregistrée : <BadgeSource source={source} />
          </span>
        </div>
        <span className="field-error">! {etat.champs?.contenu}</span>
      </div>

      {/* Tags */}
      <div className={`field${etat.champs?.tags ? " has-error" : ""}`}>
        <label htmlFor="tag-saisie">Tags</label>
        <div className="tags-input" onClick={(e) => (e.currentTarget.querySelector("input") as HTMLInputElement)?.focus()}>
          {tags.map((t) => (
            <PastilleTag key={t} nom={t} onRetirer={() => setTags(tags.filter((x) => x !== t))} />
          ))}
          <input
            id="tag-saisie"
            value={saisieTag}
            list="tags-connus"
            autoComplete="off"
            placeholder={tags.length ? "Ajouter un tag" : "Ajoute un tag puis Entrée"}
            onChange={(e) => {
              const v = e.target.value;
              // Choisi dans la liste des tags existants : ajouté directement.
              if (p.tagsConnus.includes(v)) ajouterTag(v);
              else setSaisieTag(v);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === ",") {
                e.preventDefault();
                if (saisieTag.trim()) ajouterTag(saisieTag);
              }
              if (e.key === "Backspace" && !saisieTag && tags.length) setTags(tags.slice(0, -1));
            }}
            onBlur={() => saisieTag.trim() && ajouterTag(saisieTag)}
            aria-describedby="tags-aide"
          />
        </div>
        <datalist id="tags-connus">
          {p.tagsConnus.filter((t) => !tags.includes(t)).map((t) => (
            <option key={t} value={t} />
          ))}
        </datalist>
        <span className="help" id="tags-aide">
          Entrée ou virgule pour ajouter un tag. Le premier tag donne la couleur de la fiche en mode « Par tag ».
        </span>
        <span className="field-error">! {etat.champs?.tags}</span>
      </div>

      {/* url_source */}
      <div className={`field${etat.champs?.url ? " has-error" : ""}`}>
        <label htmlFor="url_source">
          Lien web (url_source) <span className="help">— facultatif</span>
        </label>
        <input
          className="input"
          id="url_source"
          name="url_source"
          type="url"
          inputMode="url"
          placeholder="https://… (vidéo, article)"
          value={url}
          maxLength={LIMITES.url}
          onChange={(e) => setUrl(e.target.value)}
          aria-describedby="url-aide"
        />
        <span className="help" id="url-aide">
          En mode « Coller », une adresse YouTube fait passer la source à « Vidéo ».
        </span>
        <span className="field-error">! {etat.champs?.url}</span>
      </div>

      <input type="hidden" name="tags" value={JSON.stringify(tags)} />
      <input type="hidden" name="mode" value={mode} />

      <div className="row" style={{ justifyContent: "flex-end" }}>
        <Link className="btn btn-ghost" href={p.annulerHref}>
          Annuler
        </Link>
        <button type="submit" className="btn btn-primary" disabled={enCours}>
          {enCours ? "Enregistrement…" : p.creation ? "Enregistrer la fiche" : "Enregistrer les modifications"}
        </button>
      </div>
    </form>
  );
}
