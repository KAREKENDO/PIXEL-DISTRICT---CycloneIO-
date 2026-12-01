import { TILE_H, TILE_W } from "../../../shared/src/constants";

const HW = TILE_W / 2; // 32
const HH = TILE_H / 2; // 16

/** Esquina superior del rombo de la casilla (x,y) en coords de mundo */
export function toScreen(x: number, y: number): { sx: number; sy: number } {
  return { sx: (x - y) * HW, sy: (x + y) * HH };
}

/** Centro del rombo de la casilla */
export function tileCenter(x: number, y: number): { sx: number; sy: number } {
  const { sx, sy } = toScreen(x, y);
  return { sx, sy: sy + HH };
}

/** Coordenada de mundo → casilla (puede salirse del grid; validar fuera) */
export function toTile(sx: number, sy: number): { x: number; y: number } {
  const fx = sx / HW;
  const fy = sy / HH;
  return { x: Math.floor((fx + fy) / 2), y: Math.floor((fy - fx) / 2) };
}

/** zIndex de profundidad para objetos en (x,y) — admite fracciones al andar */
export function depthOf(x: number, y: number, layer: number, z = 0): number {
  return (x + y) * 10 + layer + z * 0.005;
}
