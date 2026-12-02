/* Options de l'extension : l'adresse de PowerBrain (prod ou localhost). Aucune clé, aucun mot de passe. */
const PAR_DEFAUT = "https://powerbrain-gamma.vercel.app";
// Adresses déjà autorisées par le manifeste ; pour une autre adresse, Chrome demande l'accord de la personne.
const DEJA_AUTORISEES = ["https://powerbrain-gamma.vercel.app", "http://localhost", "http://127.0.0.1"];

const champ = document.getElementById("adresse");
const etat = document.getElementById("etat");
const afficher = (texte, type) => {
  etat.textContent = texte;
  etat.className = type;
};

chrome.storage.sync.get("adresse").then(({ adresse }) => {
  champ.value = adresse || PAR_DEFAUT;
});

async function enregistrer(valeur) {
  let u;
  try {
    u = new URL(valeur.trim());
  } catch {
    return afficher("Adresse invalide : elle doit commencer par https:// (ou http://localhost en local).", "erreur");
  }
  if (u.protocol !== "https:" && !(u.protocol === "http:" && ["localhost", "127.0.0.1"].includes(u.hostname))) {
    return afficher("Utilise une adresse en https:// (http:// seulement pour localhost).", "erreur");
  }
  const origine = u.origin;
  const autorisee = DEJA_AUTORISEES.some((a) => origine === a || origine.startsWith(a + ":"));
  if (!autorisee) {
    const accord = await chrome.permissions.request({ origins: [`${origine}/*`] });
    if (!accord) return afficher("Sans ton accord, l'extension ne peut pas remplir le formulaire sur cette adresse.", "erreur");
  }
  await chrome.storage.sync.set({ adresse: origine });
  champ.value = origine;
  afficher(`Enregistré : les fiches seront envoyées vers ${origine}.`, "ok");
}

document.getElementById("enregistrer").addEventListener("click", () => enregistrer(champ.value));
document.getElementById("prod").addEventListener("click", () => enregistrer(PAR_DEFAUT));
champ.addEventListener("keydown", (e) => {
  if (e.key === "Enter") enregistrer(champ.value);
});
