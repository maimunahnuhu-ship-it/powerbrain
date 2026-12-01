/**
 * Règles de calcul du cerveau 3D — fonctions pures, testables (sans navigateur).
 * Utilisées par le moteur (components/cerveau/moteur.js) et par les couleurs (lib/fiches-regles.ts).
 * Extraites du moteur sans changer leur comportement.
 */

/** Générateur pseudo-aléatoire à graine fixe (mulberry32) : mêmes nombres à chaque visite. */
export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Zone (lobe) d'une équipe : son id modulo 8 (toujours entre 0 et 7). */
export function zoneEquipe(id: number): number {
  return ((id % 8) + 8) % 8;
}

/** Couleur d'un tag : somme des codes des lettres du nom, modulo 8 (ecrans.md § 0). */
export function indexTag(nom: string): number {
  let s = 0;
  for (let i = 0; i < nom.length; i++) s += nom.charCodeAt(i);
  return s % 8;
}

/* ---------- Forme du cerveau : deux ellipsoïdes (hémisphères) ---------- */
export const HX = 0.47,
  RA = 0.52,
  RB = 0.6,
  RC = 0.95;

/** Le point (x, y, z) est-il dans le cerveau (k < 1 : plus profond) ? */
export function inside(x: number, y: number, z: number, k: number): boolean {
  if (Math.abs(x) < 0.05 || y < -0.5) return false;
  for (let s = -1; s <= 1; s += 2) {
    const v = Math.pow((x - HX * s) / RA, 2) + Math.pow(y / RB, 2) + Math.pow(z / RC, 2);
    if (v <= k) return true;
  }
  return false;
}

/** Le lobe (0 à 7) d'un point : 4 lobes d'avant en arrière, côté gauche (pair) ou droit (impair). */
export function zoneOf(x: number, y: number, z: number): number {
  const side = x < 0 ? 0 : 1;
  const lobe = z > 0.32 ? 0 : z < -0.42 ? 3 : y >= -0.02 ? 1 : 2;
  return lobe * 2 + side;
}

/** Un point au hasard (générateur rnd) dans un lobe, éventuellement dans une tranche de profondeur zr. */
export function sampleIn(rnd: () => number, zone: number, k: number, zr?: [number, number] | null): [number, number, number] {
  for (let a = 0; a < 12000; a++) {
    const x = rnd() * 2 - 1,
      y = rnd() * 1.2 - 0.6,
      z = rnd() * 2 - 1;
    if (inside(x, y, z, k) && zoneOf(x, y, z) === zone && (!zr || (z >= zr[0] && z <= zr[1]))) return [x, y, z];
  }
  return [0, 0, 0];
}

/** Position d'une fiche dans son lobe : tirée d'une graine fixe calculée à partir de son id (elle ne bouge jamais). */
export function positionFiche(id: number, zone: number, zr?: [number, number] | null): [number, number, number] {
  return sampleIn(rng(7919 * id + 13), zone, 0.68, zr);
}
