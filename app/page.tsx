import { redirect } from "next/navigation";

/** L'adresse racine mène au Dashboard (le proxy renvoie vers /connexion si personne n'est connecté). */
export default function Accueil() {
  redirect("/dashboard");
}
