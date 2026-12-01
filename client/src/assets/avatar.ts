import { Texture } from "pixi.js";
import { CLOTH_COLORS, HAIR_COLORS, SKIN_TONES, lookKey } from "../../../shared/src/looks";
import type { AvatarLook } from "../../../shared/src/types";
import { OUTLINE, Pix, shade } from "./pixelart";
import { texFrom } from "./tiles";

// Figura de 32x64 px de arte, suelo en y=62, centrada en x=16.
// 5 orientaciones dibujadas; las 8 direcciones salen por espejado.

export type Orient = "front" | "fr" | "side" | "br" | "back";
export const POSES = [
  "stand",
  "walk0",
  "walk1",
  "walk2",
  "walk3",
  "sit",
  "wave0",
  "wave1",
  "dance0",
  "dance1",
  "dance2",
  "dance3",
] as const;
export type Pose = (typeof POSES)[number];

export function dirToOrient(dir: number): { o: Orient; mirror: boolean } {
  switch (((dir % 8) + 8) % 8) {
    case 3: return { o: "front", mirror: false };
    case 2: return { o: "fr", mirror: false };
    case 4: return { o: "fr", mirror: true };
    case 1: return { o: "side", mirror: false };
    case 5: return { o: "side", mirror: true };
    case 0: return { o: "br", mirror: false };
    case 6: return { o: "br", mirror: true };
    default: return { o: "back", mirror: false };
  }
}

interface OrientGeom {
  hx: number; // x inicial cabeza
  hw: number;
  tx: number; // x inicial torso
  tw: number;
  eyes: number[]; // x de cada ojo (2px)
  mouth: [number, number] | null; // x, ancho
  hairBack: boolean; // pelo cubre la cara trasera
}

const GEOM: Record<Orient, OrientGeom> = {
  front: { hx: 9, hw: 14, tx: 9, tw: 14, eyes: [12, 18], mouth: [14, 4], hairBack: false },
  fr: { hx: 10, hw: 13, tx: 10, tw: 12, eyes: [14, 19], mouth: [16, 3], hairBack: false },
  side: { hx: 10, hw: 12, tx: 12, tw: 8, eyes: [18], mouth: [19, 2], hairBack: false },
  br: { hx: 10, hw: 13, tx: 10, tw: 12, eyes: [], mouth: null, hairBack: true },
  back: { hx: 9, hw: 14, tx: 9, tw: 14, eyes: [], mouth: null, hairBack: true },
};

function drawFigure(look: AvatarLook, o: Orient, pose: Pose): Pix {
  const p = new Pix(32, 64);
  const g = GEOM[o];
  const skin = SKIN_TONES[look.skin];
  const skinD = shade(skin, 0.8);
  const shirt = CLOTH_COLORS[look.shirt];
  const shirtD = shade(shirt, 0.76);
  const pants = CLOTH_COLORS[look.pants];
  const pantsD = shade(pants, 0.76);
  const hairC = HAIR_COLORS[look.hair];
  const hairD = shade(hairC, 0.72);
  const shoeC = "#34343e";
  const eyeC = "#26262e";

  const sitting = pose === "sit";
  const walkF = pose.startsWith("walk") ? Number(pose[4]) : -1;
  const danceF = pose.startsWith("dance") ? Number(pose[5]) : -1;
  const waveF = pose.startsWith("wave") ? Number(pose[4]) : -1;
  const dy = sitting ? 8 : walkF === 1 || walkF === 3 ? -1 : 0;
  const dx = danceF === 1 ? -1 : danceF === 3 ? 1 : 0;

  // ---------- piernas + zapatos ----------
  if (sitting) {
    if (o === "side") {
      p.rect(13 + dx, 50, 9, 4, pants); // muslo hacia delante
      p.rect(19 + dx, 54, 3, 5, pantsD); // espinilla
      p.rect(18 + dx, 59, 5, 3, shoeC);
    } else {
      const lx = g.tx + 2;
      p.rect(lx + dx, 52, 5, 7, pants);
      p.rect(lx + 5 + dx, 52, 5, 7, pantsD);
      p.rect(lx - 1 + dx, 59, 6, 3, shoeC);
      p.rect(lx + 5 + dx, 59, 6, 3, shoeC);
    }
  } else if (o === "side") {
    const stride = walkF === 0 ? 2 : walkF === 2 ? -2 : 0;
    // pierna trasera
    p.rect(13 - stride + dx, 44, 4, 15, pantsD);
    p.rect(12 - stride + dx, 59, 6, 3, shade(shoeC, 0.8));
    // pierna delantera
    p.rect(15 + stride + dx, 44, 4, 15, pants);
    p.rect(14 + stride + dx, 59, 6, 3, shoeC);
  } else {
    const spread = danceF >= 0 ? 1 : 0;
    const liftL = walkF === 1 ? 2 : 0;
    const liftR = walkF === 3 ? 2 : 0;
    const lx = g.tx + 2 - spread;
    const rx = g.tx + g.tw - 7 + spread;
    p.rect(lx + dx, 44, 5, 15 - liftL, pants);
    p.rect(rx + dx, 44, 5, 15 - liftR, pantsD);
    p.rect(lx - 1 + dx, 59 - liftL, 6, 3, shoeC);
    p.rect(rx + dx, 59 - liftR, 6, 3, shoeC);
  }

  // ---------- torso ----------
  const ty = 30 + dy;
  const th = sitting ? 22 : 14;
  p.rect(g.tx + dx, ty, g.tw, sitting ? 14 : th, shirt);
  p.rect(g.tx + g.tw - 2 + dx, ty, 2, sitting ? 14 : th, shirtD);
  p.rect(g.tx + dx, ty + (sitting ? 13 : th - 1), g.tw, 1, shirtD);

  // ---------- brazos ----------
  const armY = ty;
  const drawArm = (ax: number, lift: number, darker: boolean) => {
    p.rect(ax + dx, armY - lift, 3, 11, darker ? shirtD : shirt);
    p.rect(ax + dx, armY + 11 - lift, 3, 3, darker ? skinD : skin);
  };
  if (waveF >= 0) {
    // brazo derecho levantado saludando
    const ax = g.tx + g.tw + dx;
    if (o === "side") {
      p.rect(17, armY - 10, 3, 12, shirt);
      p.rect(17 + (waveF ? 2 : 0), armY - 13, 3, 3, skin);
    } else {
      drawArm(g.tx - 3, 0, true);
      p.rect(ax, armY - 10, 3, 12, shirt);
      p.rect(ax + (waveF ? 2 : 0), armY - 13, 3, 3, skin);
    }
  } else if (danceF >= 0) {
    const up = danceF === 1 || danceF === 3;
    const axL = g.tx - 5 + dx;
    const axR = g.tx + g.tw + 2 + dx;
    if (up) {
      p.rect(axL + 2, armY - 6, 3, 7, shirtD);
      p.rect(axL + 2, armY - 9, 3, 3, skinD);
      p.rect(axR - 2, armY - 6, 3, 7, shirt);
      p.rect(axR - 2, armY - 9, 3, 3, skin);
    } else {
      p.rect(axL - 1, armY + 2, 6, 3, shirtD);
      p.rect(axL - 3, armY + 2, 2, 3, skinD);
      p.rect(axR - 2, armY + 2, 6, 3, shirt);
      p.rect(axR + 4, armY + 2, 2, 3, skin);
    }
  } else if (o === "side") {
    const swing = walkF === 0 ? 2 : walkF === 2 ? -2 : 0;
    p.rect(15 + swing + dx, armY + (sitting ? 1 : 0), 3, 11, shirtD);
    p.rect(15 + swing + dx, armY + 11 + (sitting ? 1 : 0), 3, 3, skin);
  } else {
    const swingL = walkF === 0 ? -2 : walkF === 2 ? 2 : 0;
    const swingR = -swingL;
    drawArm(g.tx - 3, swingL, true);
    drawArm(g.tx + g.tw, swingR, false);
  }

  // ---------- cabeza ----------
  const hy = 18 + dy;
  p.rect(g.hx + dx, hy, g.hw, 12, skin);
  p.rect(g.hx + g.hw - 2 + dx, hy, 2, 12, skinD);
  p.rect(g.hx + dx, hy + 11, g.hw, 1, skinD);
  for (const ex of g.eyes) {
    p.rect(ex + dx, hy + 5, 2, 2, eyeC);
    p.px(ex + dx, hy + 5, "#f4f4f8");
  }
  if (g.mouth) p.rect(g.mouth[0] + dx, hy + 9, g.mouth[1], 1, shade(skin, 0.62));

  // ---------- pelo ----------
  const hs = look.hairStyle;
  if (hs > 0) {
    p.rect(g.hx - 1 + dx, hy - 5, g.hw + 2, 5, hairC); // casquete
    p.rect(g.hx - 1 + dx, hy - 5, g.hw + 2, 1, shade(hairC, 1.18));
    // flequillo dentado
    for (let x = g.hx; x < g.hx + g.hw; x += 3) p.px(x + dx, hy, hairC);
    if (g.hairBack) {
      p.rect(g.hx + dx, hy, g.hw, hs === 2 ? 16 : 10, hairC);
      p.rect(g.hx + dx, hy, 2, hs === 2 ? 16 : 10, shade(hairC, 1.12));
    } else if (o === "side") {
      p.rect(g.hx - 1 + dx, hy, 5, hs === 2 ? 14 : 7, hairC); // nuca
      p.px(g.hx + 4 + dx, hy + 1, hairD);
    } else {
      // patillas
      p.rect(g.hx - 1 + dx, hy, 2, hs === 2 ? 13 : 4, hairC);
      p.rect(g.hx + g.hw - 1 + dx, hy, 2, hs === 2 ? 13 : 4, hairD);
    }
    if (hs === 3) {
      for (let i = 0; i < 5; i++) p.rect(g.hx + 1 + i * 3 + dx, hy - 7, 2, 2, hairC);
    }
  }

  p.outline(OUTLINE);
  return p;
}

// ---- caché de texturas por look ----
export type AvatarTexSet = Map<string, Texture>; // clave `${orient}:${pose}`
const setCache = new Map<string, AvatarTexSet>();

export function avatarTextures(look: AvatarLook): AvatarTexSet {
  const key = lookKey(look);
  const hit = setCache.get(key);
  if (hit) return hit;
  const set: AvatarTexSet = new Map();
  const orients: Orient[] = ["front", "fr", "side", "br", "back"];
  for (const o of orients) {
    for (const pose of POSES) {
      set.set(`${o}:${pose}`, texFrom(drawFigure(look, o, pose)));
    }
  }
  setCache.set(key, set);
  return set;
}
