import { Texture } from "pixi.js";
import { FLOOR_STYLES, WALL_STYLES } from "../../../shared/src/templates";
import { Pix, shade } from "./pixelart";

// Todo el arte se dibuja a media resolución (1 casilla = 32x16 px de arte)
// y se escala x2 con 'nearest' para el look pixelado.

export function texFrom(p: Pix): Texture {
  const t = Texture.from(p.canvas);
  t.source.scaleMode = "nearest";
  return t;
}

/** Itera las filas del rombo de suelo (canvas 32x20, rombo en y 0..15) */
function diamondRows(cb: (y: number, x0: number, w: number) => void) {
  for (let r = 0; r < 8; r++) {
    const span = 16 - 2 * r;
    cb(7 - r, 16 - span, span * 2);
    cb(8 + r, 16 - span, span * 2);
  }
}

const tileCache = new Map<string, Texture>();

/** Baldosa de suelo. parity alterna el patrón en damero. */
export function floorTile(style: number, parity: 0 | 1, dark = false): Texture {
  const key = `${style}:${parity}:${dark}`;
  const hit = tileCache.get(key);
  if (hit) return hit;

  const s = FLOOR_STYLES[style] ?? FLOOR_STYLES[0];
  const p = new Pix(32, 20);
  const mul = dark ? 0.72 : 1;
  const base = shade(parity && style === 2 ? s.alt : s.base, mul);
  const alt = shade(parity && style === 2 ? s.base : s.alt, mul);
  const edge = shade(s.edge, mul);

  // grosor inferior (labio 3d)
  p.diamond(16, 12, 16, shade(s.edge, 0.7 * mul));
  // rombo principal con borde
  p.diamond(16, 8, 16, edge);
  diamondRows((y, x0, w) => {
    p.rect(x0 + 2, y, w - 4, 1, base);
  });
  // patrones
  if (style === 0) {
    // parqué: lamas horizontales
    diamondRows((y, x0, w) => {
      if ((y + (parity ? 2 : 0)) % 4 === 0) p.rect(x0 + 2, y, w - 4, 1, alt);
    });
  } else if (style === 1 || style === 3 || style === 4) {
    // moteado sutil determinista
    diamondRows((y, x0, w) => {
      for (let x = x0 + 2; x < x0 + w - 2; x++) {
        if ((x * 7 + y * 13 + parity * 3) % 11 === 0) p.px(x, y, alt);
      }
    });
  }

  const t = texFrom(p);
  tileCache.set(key, t);
  return t;
}

const wallCache = new Map<string, Texture>();
const WALL_ART_H = 50; // 100 px reales

/** Pared del borde superior-derecho de la casilla (cuando (x,y-1) no es suelo) */
export function wallN(style: number): Texture {
  const key = `n${style}`;
  const hit = wallCache.get(key);
  if (hit) return hit;
  const s = WALL_STYLES[style] ?? WALL_STYLES[0];
  const p = new Pix(16, WALL_ART_H + 10);
  for (let i = 0; i < 16; i++) {
    const base = Math.floor((i + 1) / 2);
    p.rect(i, base, 1, WALL_ART_H, s.face);
    p.rect(i, base, 1, 3, s.top); // remate superior
    p.px(i, base + WALL_ART_H - 1, s.line); // zócalo
    p.px(i, base + WALL_ART_H - 2, shade(s.line, 1.25));
  }
  const t = texFrom(p);
  wallCache.set(key, t);
  return t;
}

/** Pared del borde superior-izquierdo (cuando (x-1,y) no es suelo) */
export function wallW(style: number): Texture {
  const key = `w${style}`;
  const hit = wallCache.get(key);
  if (hit) return hit;
  const s = WALL_STYLES[style] ?? WALL_STYLES[0];
  const p = new Pix(16, WALL_ART_H + 10);
  for (let i = 0; i < 16; i++) {
    const base = Math.floor((16 - i) / 2);
    p.rect(i, base, 1, WALL_ART_H, s.side);
    p.rect(i, base, 1, 3, s.top);
    p.px(i, base + WALL_ART_H - 1, s.line);
    p.px(i, base + WALL_ART_H - 2, shade(s.line, 1.25));
  }
  const t = texFrom(p);
  wallCache.set(key, t);
  return t;
}

let cursorTex: Texture | null = null;

/** Cursor de casilla: rombo hueco blanco */
export function tileCursor(): Texture {
  if (cursorTex) return cursorTex;
  const p = new Pix(32, 16);
  p.diamond(16, 8, 16, "#ffffff");
  p.ctx.globalCompositeOperation = "destination-out";
  p.diamond(16, 8, 12, "#000000");
  p.ctx.globalCompositeOperation = "source-over";
  p.diamond(16, 8, 12, "rgba(255,255,255,0.18)");
  cursorTex = texFrom(p);
  return cursorTex;
}

let shadowTex: Texture | null = null;

/** Sombra elíptica bajo el avatar */
export function avatarShadow(): Texture {
  if (shadowTex) return shadowTex;
  const p = new Pix(20, 10);
  p.diamond(10, 5, 8, "rgba(10,8,12,0.35)");
  shadowTex = texFrom(p);
  return shadowTex;
}
