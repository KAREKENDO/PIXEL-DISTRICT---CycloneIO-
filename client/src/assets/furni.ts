import { Texture } from "pixi.js";
import { FURNI_BY_ID, footprint, type FurniDef } from "../../../shared/src/furni";
import { OUTLINE, Pix, boxColors, shade } from "./pixelart";
import { texFrom } from "./tiles";

// Cada mueble se dibuja en un canvas cuyo punto (ax,ay) es la esquina
// frontal inferior de su huella. En mundo se ancla a cornerScreen(x+fw, y+fh).
export interface FurniTex {
  tex: Texture;
  ax: number; // anclaje en px de arte
  ay: number;
  cw: number; // tamaño del canvas en px de arte
  ch: number;
}

type Side = "farX" | "nearX" | "farY" | "nearY";

/** Lado donde va el respaldo según la rotación (dirección a la que mira) */
function backSide(rot: number): Side {
  switch (((rot % 8) + 8) % 8) {
    case 2: return "farX";
    case 4: return "farY";
    case 6: return "nearX";
    default: return "nearY"; // rot 0
  }
}

interface SlabPos {
  bx: number;
  by: number;
  w: number;
  d: number;
  front: boolean; // se dibuja después del asiento
}

function slabBox(side: Side, fx: number, fy: number, wExt: number, dExt: number, thick: number, inset: number): SlabPos {
  switch (side) {
    case "farX": {
      const k = dExt - thick;
      return { bx: fx - k + inset, by: fy - k / 2 - inset / 2, w: wExt - 2 * inset, d: thick, front: false };
    }
    case "nearX":
      return { bx: fx + inset, by: fy - inset / 2, w: wExt - 2 * inset, d: thick, front: true };
    case "farY": {
      const k = wExt - thick;
      return { bx: fx + k - inset, by: fy - k / 2 - inset / 2, w: thick, d: dExt - 2 * inset, front: false };
    }
    case "nearY":
      return { bx: fx - inset, by: fy - inset / 2, w: thick, d: dExt - 2 * inset, front: true };
  }
}

function draw(def: FurniDef, rot: number, p: Pix, fx: number, fy: number, fw: number, fh: number) {
  const wExt = fh * 16; // extensión iso hacia la derecha (eje -y)
  const dExt = fw * 16; // extensión iso hacia la izquierda (eje -x)
  const c = boxColors(def.colors[0]);
  const c2 = boxColors(def.colors[1] ?? shade(def.colors[0], 0.8));
  const cx = fx + (1 - fw) * 8 - (1 - fh) * 8 + (fw - 1) * 0; // centro casilla origen aprox
  const cy = fy - 8 * fw - 8 * fh + 8 * (fw + fh - 2) - 8 + 8 * 0; // (solo 1x1 lo usa)
  const c1x = fx; // centro exacto para huella 1x1
  const c1y = fy - 8;
  void cx; void cy;

  const box = (bx: number, by: number, w: number, d: number, h: number, col = c) =>
    p.isoBox(bx, by, w, d, h, col);

  switch (def.shape) {
    case "chair": {
      const back = slabBox(backSide(rot), fx, fy, 16, 16, 4, 2);
      if (!back.front) box(back.bx, back.by, back.w, back.d, 26, c2);
      const legC = shade(def.colors[1] ?? def.colors[0], 0.7);
      p.rect(fx - 13, fy - 12, 2, 8, legC);
      p.rect(fx + 11, fy - 12, 2, 8, legC);
      p.rect(fx - 1, fy - 9, 2, 8, legC);
      box(fx, fy - 11, 12, 12, 5, c);
      if (back.front) box(back.bx, back.by, back.w, back.d, 26, c2);
      break;
    }
    case "stool": {
      const tall = def.id === "stool_bar";
      const h = tall ? 14 : 8;
      const legC = shade(def.colors[1], 0.75);
      p.rect(fx - 11, fy - h - 3, 2, h, legC);
      p.rect(fx + 9, fy - h - 3, 2, h, legC);
      p.rect(fx - 1, fy - h - 1, 2, h, legC);
      box(fx, fy - 2 - h, tall ? 10 : 12, tall ? 10 : 12, 4, c);
      break;
    }
    case "sofa": {
      const back = slabBox(backSide(rot), fx, fy, wExt, dExt, 4, 1);
      const longEnds: Side[] = fw > fh ? ["farX", "nearX"] : ["farY", "nearY"];
      const armF = slabBox(longEnds[0], fx, fy, wExt, dExt, 5, 1);
      const armN = slabBox(longEnds[1], fx, fy, wExt, dExt, 5, 1);
      if (!back.front) box(back.bx, back.by, back.w, back.d, 27, c2);
      box(armF.bx, armF.by, armF.w, armF.d, 19, c2);
      box(fx, fy - 2, wExt - 4, dExt - 4, 8, c2); // base
      box(fx, fy - 9, wExt - 4, dExt - 4, 5, c); // cojines
      box(armN.bx, armN.by, armN.w, armN.d, 19, c2);
      if (back.front) box(back.bx, back.by, back.w, back.d, 27, c2);
      break;
    }
    case "table": {
      const legH = def.height - 4;
      const legC = shade(def.colors[1], 0.75);
      p.rect(fx - dExt + 3, fy - dExt / 2 - 2 - legH, 2, legH, legC);
      p.rect(fx + wExt - 5, fy - wExt / 2 - 2 - legH, 2, legH, legC);
      p.rect(fx - 1, fy - 3 - legH, 2, legH + 1, legC);
      box(fx, fy - legH, wExt, dExt, 4, c);
      break;
    }
    case "table_small": {
      const legH = def.height - 4;
      const legC = shade(def.colors[1], 0.75);
      p.rect(fx - 11, fy - 7 - legH, 2, legH, legC);
      p.rect(fx + 9, fy - 7 - legH, 2, legH, legC);
      p.rect(fx - 1, fy - 3 - legH, 2, legH, legC);
      box(fx, fy - 2 - legH, 13, 13, 4, c);
      break;
    }
    case "counter": {
      box(fx, fy - 1, wExt - 2, dExt - 2, 21, c);
      box(fx, fy - 22, wExt, dExt, 3, boxColors(shade(def.colors[0], 1.3)));
      break;
    }
    case "rug": {
      box(fx, fy - 1, wExt - 2, dExt - 2, 1, c);
      box(fx, fy - 5, wExt - 10, dExt - 10, 1, c2);
      box(fx, fy - 1 - (wExt + dExt) / 4 + 2, 6, 6, 1, c);
      break;
    }
    case "plant_palm": {
      box(fx, fy - 5, 8, 8, 7, boxColors(def.colors[1]));
      p.rect(c1x - 1, fy - 26, 2, 15, shade(def.colors[1], 0.8));
      const g1 = def.colors[0];
      const g2 = shade(g1, 0.78);
      const tip = [
        [-1, -0.4], [1, -0.4], [-1, 0.35], [1, 0.35], [-0.3, -1], [0.4, -1],
      ];
      tip.forEach(([vx, vy], i) => {
        for (let t = 0; t < 8; t++) {
          const bend = Math.floor(t * t * 0.09);
          p.px(c1x + Math.round(vx * t), fy - 28 + Math.round(vy * t) + bend, i % 2 ? g1 : g2);
          p.px(c1x + Math.round(vx * t), fy - 27 + Math.round(vy * t) + bend, i % 2 ? g2 : g1);
        }
      });
      break;
    }
    case "plant_flower": {
      box(fx, fy - 4, 8, 8, 5, boxColors("#b8722c"));
      const stemY = [9, 11, 8];
      [-4, 0, 4].forEach((ox, i) => {
        p.rect(c1x + ox, fy - 11 - stemY[i], 1, stemY[i], "#2f9e44");
        const hy = fy - 12 - stemY[i];
        p.rect(c1x + ox - 1, hy, 3, 1, def.colors[0]);
        p.rect(c1x + ox, hy - 1, 1, 3, def.colors[0]);
        p.px(c1x + ox, hy, def.colors[1]);
      });
      break;
    }
    case "lamp": {
      box(fx, fy - 4, 6, 6, 3, boxColors(def.colors[1]));
      p.rect(c1x - 1, fy - 32, 2, 26, shade(def.colors[1], 0.85));
      for (let r = 0; r < 9; r++) {
        const w = 16 - r;
        p.rect(c1x - Math.floor(w / 2), fy - 41 + r, w, 1, r < 2 ? shade(def.colors[0], 1.15) : def.colors[0]);
      }
      p.rect(c1x - 4, fy - 33, 8, 1, shade(def.colors[0], 1.3));
      break;
    }
    case "lava_lamp": {
      p.rect(c1x - 3, fy - 6, 7, 4, "#9aa3ad");
      for (let r = 0; r < 17; r++) {
        const w = 4 + Math.floor((r / 16) * 6);
        p.rect(c1x - Math.floor(w / 2), fy - 23 + r, w, 1, def.colors[1]);
      }
      const blobs: Array<[number, number]> = [[-1, -19], [1, -14], [-2, -10], [1, -8]];
      for (const [ox, oy] of blobs) {
        p.rect(c1x + ox, fy + oy, 2, 2, def.colors[0]);
      }
      p.rect(c1x - 1, fy - 26, 3, 3, "#9aa3ad");
      break;
    }
    case "bookshelf": {
      box(fx, fy - 1, 14, 9, 54, c);
      const bookCols = ["#b03a2e", "#2980b9", "#27ae60", "#f1c40f", "#8e44ad", "#e67e22"];
      for (const sh of [10, 24, 38]) {
        for (let i = 1; i < 13; i++) {
          p.px(fx + i, fy - 1 - Math.floor(i / 2) - sh, shade(def.colors[1], 0.7));
          if (i % 2 === 1 && i < 12) {
            const bh = 8 + ((i * 5) % 4);
            p.rect(fx + i, fy - 2 - Math.floor(i / 2) - sh - bh, 2, bh, bookCols[(i + sh) % bookCols.length]);
          }
        }
      }
      break;
    }
    case "tv": {
      box(fx, fy - 1, 13, 9, 15, c);
      for (let i = 2; i < 12; i++) {
        for (let k = 4; k < 13; k++) {
          p.px(fx + i, fy - 1 - Math.floor(i / 2) - k, k % 2 ? def.colors[1] : shade(def.colors[1], 0.85));
        }
      }
      p.px(fx + 3, fy - 1 - 1 - 10, "#e8f6fa");
      for (let j = 0; j < 4; j++) {
        p.px(fx + 3 - j, fy - 19 - j, "#777f88");
        p.px(fx + 8 + j, fy - 19 - j, "#777f88");
      }
      break;
    }
    case "crate": {
      box(fx, fy - 1, 14, 14, 11, c);
      for (let i = 0; i < 14; i++) {
        const k1 = Math.round((i / 13) * 9);
        p.px(fx + i, fy - 2 - Math.floor(i / 2) - k1, shade(def.colors[1], 0.85));
        p.px(fx + i, fy - 2 - Math.floor(i / 2) - (9 - k1), shade(def.colors[1], 0.85));
      }
      break;
    }
    case "fridge": {
      box(fx, fy - 1, 12, 9, 46, c);
      for (let i = 1; i < 11; i++) p.px(fx + i, fy - 1 - Math.floor(i / 2) - 32, shade(def.colors[1], 0.8));
      p.rect(fx + 2, fy - 2 - 1 - 26, 2, 9, shade(def.colors[1], 0.7));
      break;
    }
    case "duck": {
      const rows = [4, 8, 10, 10, 8];
      rows.forEach((w, i) => p.rect(c1x - Math.floor(w / 2), fy - 8 + i, w, 1, def.colors[0]));
      p.rect(c1x - 3, fy - 5, 4, 2, shade(def.colors[0], 0.82)); // ala
      const hr = [4, 5, 5, 4];
      hr.forEach((w, i) => p.rect(c1x + 2, fy - 13 + i, w, 1, def.colors[0]));
      p.rect(c1x + 6, fy - 11, 3, 2, def.colors[1]); // pico
      p.px(c1x + 4, fy - 12, "#26262e");
      break;
    }
    case "teddy": {
      p.rect(c1x - 5, fy - 16, 3, 3, def.colors[0]);
      p.rect(c1x + 2, fy - 16, 3, 3, def.colors[0]);
      const hr = [6, 8, 8, 8, 6];
      hr.forEach((w, i) => p.rect(c1x - Math.floor(w / 2), fy - 15 + i, w, 1, def.colors[0]));
      p.rect(c1x - 1, fy - 12, 3, 2, shade(def.colors[0], 1.25)); // hocico
      p.px(c1x - 2, fy - 13, "#26262e");
      p.px(c1x + 1, fy - 13, "#26262e");
      const br = [10, 12, 12, 10, 8];
      br.forEach((w, i) => p.rect(c1x - Math.floor(w / 2), fy - 9 + i, w, 1, def.colors[1]));
      p.rect(c1x - 2, fy - 8, 4, 4, shade(def.colors[0], 1.2)); // barriga
      p.rect(c1x - 8, fy - 9, 3, 4, def.colors[1]);
      p.rect(c1x + 5, fy - 9, 3, 4, def.colors[1]);
      break;
    }
    case "trophy": {
      p.rect(c1x - 5, fy - 4, 10, 3, shade(def.colors[1], 0.85));
      p.rect(c1x - 1, fy - 9, 2, 5, def.colors[1]);
      for (let r = 0; r < 9; r++) {
        const w = 12 - Math.floor((r / 8) * 8);
        p.rect(c1x - Math.floor(w / 2), fy - 18 + r, w, 1, r < 2 ? shade(def.colors[0], 1.2) : def.colors[0]);
      }
      p.px(c1x - 8, fy - 16, def.colors[0]);
      p.px(c1x - 8, fy - 15, def.colors[0]);
      p.px(c1x + 7, fy - 16, def.colors[0]);
      p.px(c1x + 7, fy - 15, def.colors[0]);
      p.rect(c1x - 1, fy - 17, 1, 6, shade(def.colors[0], 1.35)); // brillo
      break;
    }
  }
}

function render(defId: string, rot: number): { p: Pix; fx: number; fy: number; cw: number; ch: number; normRot: number } {
  const def = FURNI_BY_ID.get(defId)!;
  const directional = def.shape === "chair" || def.shape === "sofa";
  const sized = def.w !== def.h;
  const normRot = directional ? ((rot % 8) + 8) % 8 : sized ? rot % 4 : 0;
  const { w: fw, h: fh } = footprint(def, normRot);
  const cw = (fw + fh) * 16 + 8;
  const ch = (fw + fh) * 8 + 76;
  const p = new Pix(cw, ch);
  const fx = 4 + fw * 16;
  const fy = ch - 4;
  draw(def, normRot, p, fx, fy, fw, fh);
  p.outline(OUTLINE);
  return { p, fx, fy, cw, ch, normRot };
}

const cache = new Map<string, FurniTex>();

export function furniTexture(defId: string, rot: number): FurniTex {
  const def = FURNI_BY_ID.get(defId)!;
  const directional = def.shape === "chair" || def.shape === "sofa";
  const sized = def.w !== def.h;
  const normRot = directional ? ((rot % 8) + 8) % 8 : sized ? rot % 4 : 0;
  const key = `${defId}:${normRot}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const r = render(defId, rot);
  const out: FurniTex = { tex: texFrom(r.p), ax: r.fx, ay: r.fy, cw: r.cw, ch: r.ch };
  cache.set(key, out);
  return out;
}

const iconCache = new Map<string, string>();

/** Icono dataURL para catálogo e inventario */
export function furniIcon(defId: string): string {
  const hit = iconCache.get(defId);
  if (hit) return hit;
  const r = render(defId, 2);
  const url = r.p.canvas.toDataURL();
  iconCache.set(defId, url);
  return url;
}
