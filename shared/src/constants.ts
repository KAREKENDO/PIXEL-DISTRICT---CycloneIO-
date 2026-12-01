// Constantes compartidas cliente/servidor
export const TILE_W = 64; // ancho del rombo de suelo en px
export const TILE_H = 32; // alto del rombo de suelo en px
export const WALK_MS = 460; // duración de un paso de casilla
export const TICK_MS = 120; // tick del servidor
export const WALL_HEIGHT = 100; // altura visual de pared en px
export const ART_SCALE = 2; // 1 píxel de arte = 2 px de pantalla
export const CREDITS_START = 500;
export const CREDITS_PER_MIN = 2;
export const CHAT_MAX_LEN = 120;
export const NAME_MAX_LEN = 16;

// Direcciones: 8, en sentido horario.
// Ejes: x+ = abajo-derecha en pantalla, y+ = abajo-izquierda.
export const DIRS: ReadonlyArray<readonly [number, number]> = [
  [0, -1], // 0 arriba-derecha
  [1, -1], // 1 derecha
  [1, 0], //  2 abajo-derecha
  [1, 1], //  3 abajo
  [0, 1], //  4 abajo-izquierda
  [-1, 1], // 5 izquierda
  [-1, 0], // 6 arriba-izquierda
  [-1, -1], // 7 arriba
];

export function dirFromDelta(dx: number, dy: number): number {
  const sx = Math.sign(dx);
  const sy = Math.sign(dy);
  for (let i = 0; i < 8; i++) {
    if (DIRS[i][0] === sx && DIRS[i][1] === sy) return i;
  }
  return 3;
}
