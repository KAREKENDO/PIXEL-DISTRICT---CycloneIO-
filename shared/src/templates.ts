// Plantillas de sala: grid de strings ('x' = vacío, '0' = suelo) + puerta.
export interface RoomTemplate {
  id: string;
  name: string;
  grid: string[];
  door: { x: number; y: number }; // casilla de aparición (debe ser suelo)
}

export const ROOM_TEMPLATES: RoomTemplate[] = [
  {
    id: "small",
    name: "Apartamento (8x8)",
    grid: [
      "00000000",
      "00000000",
      "00000000",
      "00000000",
      "00000000",
      "00000000",
      "00000000",
      "00000000",
    ],
    door: { x: 3, y: 0 },
  },
  {
    id: "medium",
    name: "Loft (10x10)",
    grid: [
      "0000000000",
      "0000000000",
      "0000000000",
      "0000000000",
      "0000000000",
      "0000000000",
      "0000000000",
      "0000000000",
      "0000000000",
      "0000000000",
    ],
    door: { x: 4, y: 0 },
  },
  {
    id: "lshape",
    name: "Ático en L (12x12)",
    grid: [
      "000000xxxxxx",
      "000000xxxxxx",
      "000000xxxxxx",
      "000000xxxxxx",
      "000000xxxxxx",
      "000000000000",
      "000000000000",
      "000000000000",
      "000000000000",
      "000000000000",
      "000000000000",
      "000000000000",
    ],
    door: { x: 2, y: 0 },
  },
  {
    id: "large",
    name: "Salón de Baile (14x12)",
    grid: [
      "00000000000000",
      "00000000000000",
      "00000000000000",
      "00000000000000",
      "00000000000000",
      "00000000000000",
      "00000000000000",
      "00000000000000",
      "00000000000000",
      "00000000000000",
      "00000000000000",
      "00000000000000",
    ],
    door: { x: 6, y: 0 },
  },
];

export const TEMPLATES_BY_ID = new Map(ROOM_TEMPLATES.map((t) => [t.id, t]));

// El grid se indexa grid[y][x] — y = fila, x = columna.
export function isFloor(grid: string[], x: number, y: number): boolean {
  return y >= 0 && y < grid.length && x >= 0 && x < grid[y].length && grid[y][x] === "0";
}

export const FLOOR_STYLES = [
  { name: "Parqué", base: "#9c7a4a", alt: "#8d6c3e", edge: "#6b5026" },
  { name: "Baldosa Azul", base: "#8aa6c0", alt: "#7d99b4", edge: "#54708a" },
  { name: "Ajedrez", base: "#b8b2a6", alt: "#8f897d", edge: "#6b6557" },
  { name: "Moqueta Roja", base: "#a8504a", alt: "#9a453f", edge: "#702e29" },
  { name: "Césped", base: "#6fae5c", alt: "#63a150", edge: "#477539" },
];

export const WALL_STYLES = [
  { name: "Crema", face: "#d8cfae", side: "#bfb38c", top: "#eae3c8", line: "#a89c74" },
  { name: "Azul Hotel", face: "#9db8d2", side: "#7e9cb8", top: "#bdd2e6", line: "#67849e" },
  { name: "Rosa Retro", face: "#d9a8c0", side: "#bd87a4", top: "#e8c4d6", line: "#a06c88" },
  { name: "Verde Menta", face: "#a8d2b4", side: "#88b896", top: "#c4e6cc", line: "#6c9e7a" },
];
