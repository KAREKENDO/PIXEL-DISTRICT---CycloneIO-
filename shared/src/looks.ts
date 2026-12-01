import type { AvatarLook } from "./types";

// Paletas de personalización del avatar
export const SKIN_TONES = [
  "#f5d3a8",
  "#eebd8c",
  "#d9a066",
  "#b07b48",
  "#8a5a2e",
  "#62421f",
];

export const HAIR_COLORS = [
  "#2b1c0e",
  "#5a3b1a",
  "#8a5a24",
  "#c98c3c",
  "#e8c170",
  "#1a1a22",
  "#b03a2e",
  "#7d4ccb",
];

export const CLOTH_COLORS = [
  "#c0392b",
  "#e67e22",
  "#f1c40f",
  "#27ae60",
  "#16a085",
  "#2980b9",
  "#3a5fcd",
  "#8e44ad",
  "#e84393",
  "#2c3e50",
  "#7f8c8d",
  "#ecf0f1",
];

export const HAIR_STYLES = ["Rapado", "Corto", "Melena", "Punta"];

export function randomLook(rng: () => number = Math.random): AvatarLook {
  return {
    skin: Math.floor(rng() * SKIN_TONES.length),
    hairStyle: 1 + Math.floor(rng() * 3),
    hair: Math.floor(rng() * HAIR_COLORS.length),
    shirt: Math.floor(rng() * CLOTH_COLORS.length),
    pants: Math.floor(rng() * CLOTH_COLORS.length),
  };
}

export function lookKey(l: AvatarLook): string {
  return `${l.skin}-${l.hairStyle}-${l.hair}-${l.shirt}-${l.pants}`;
}

export function sanitizeLook(l: AvatarLook): AvatarLook {
  const clamp = (v: unknown, n: number) =>
    Math.max(0, Math.min(n - 1, Math.floor(Number(v) || 0)));
  return {
    skin: clamp(l?.skin, SKIN_TONES.length),
    hairStyle: clamp(l?.hairStyle, 4),
    hair: clamp(l?.hair, HAIR_COLORS.length),
    shirt: clamp(l?.shirt, CLOTH_COLORS.length),
    pants: clamp(l?.pants, CLOTH_COLORS.length),
  };
}
