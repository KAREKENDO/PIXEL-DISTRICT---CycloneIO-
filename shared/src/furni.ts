// Catálogo de muebles. shape = función de dibujo en el cliente.
export interface FurniDef {
  id: string;
  name: string;
  desc: string;
  shape:
    | "chair"
    | "stool"
    | "sofa"
    | "table"
    | "table_small"
    | "rug"
    | "plant_palm"
    | "plant_flower"
    | "lamp"
    | "lava_lamp"
    | "bookshelf"
    | "tv"
    | "crate"
    | "fridge"
    | "duck"
    | "teddy"
    | "trophy"
    | "counter";
  colors: string[]; // paleta principal del mueble
  price: number;
  w: number; // huella en casillas (con rot 0)
  h: number;
  solid: boolean; // bloquea el paso
  flat?: boolean; // alfombras: sin volumen, se pisa
  canSit?: boolean;
  sitHeight?: number; // px de arte
  canStack?: boolean; // se pueden poner cosas encima
  height: number; // altura visual en px de arte (para apilar)
  small?: boolean; // puede colocarse encima de un canStack
}

const F = (d: FurniDef) => d;

export const FURNI_CATALOG: FurniDef[] = [
  // --- Asientos ---
  F({ id: "chair_wood", name: "Silla Norba", desc: "Clásica silla de madera.", shape: "chair", colors: ["#a9743c", "#8a5a24"], price: 8, w: 1, h: 1, solid: true, canSit: true, sitHeight: 14, height: 22 }),
  F({ id: "chair_red", name: "Silla Plasto Roja", desc: "Plástico brillante retro.", shape: "chair", colors: ["#d63e3e", "#a82a2a"], price: 10, w: 1, h: 1, solid: true, canSit: true, sitHeight: 14, height: 22 }),
  F({ id: "chair_blue", name: "Silla Plasto Azul", desc: "Plástico brillante retro.", shape: "chair", colors: ["#3e6bd6", "#2a4ba8"], price: 10, w: 1, h: 1, solid: true, canSit: true, sitHeight: 14, height: 22 }),
  F({ id: "stool_green", name: "Taburete Verde", desc: "Sencillo y apañado.", shape: "stool", colors: ["#3da354", "#2a7a3c"], price: 6, w: 1, h: 1, solid: true, canSit: true, sitHeight: 12, height: 12 }),
  F({ id: "sofa_red", name: "Sofá Imperial Rojo", desc: "Dos plazas de lujo.", shape: "sofa", colors: ["#c0392b", "#922b21"], price: 25, w: 2, h: 1, solid: true, canSit: true, sitHeight: 13, height: 24 }),
  F({ id: "sofa_blue", name: "Sofá Imperial Azul", desc: "Dos plazas de lujo.", shape: "sofa", colors: ["#2980b9", "#1f618d"], price: 25, w: 2, h: 1, solid: true, canSit: true, sitHeight: 13, height: 24 }),
  F({ id: "stool_bar", name: "Taburete de Bar", desc: "Alto, para la barra.", shape: "stool", colors: ["#444a55", "#2e333c"], price: 9, w: 1, h: 1, solid: true, canSit: true, sitHeight: 18, height: 18 }),

  // --- Mesas / superficies ---
  F({ id: "table_wood", name: "Mesa Comedor", desc: "Madera noble, 2x2.", shape: "table", colors: ["#a9743c", "#8a5a24"], price: 22, w: 2, h: 2, solid: true, canStack: true, height: 20 }),
  F({ id: "table_small", name: "Mesita Auxiliar", desc: "Cabe en cualquier lado.", shape: "table_small", colors: ["#b8893f", "#8a5a24"], price: 12, w: 1, h: 1, solid: true, canStack: true, height: 18 }),
  F({ id: "counter", name: "Barra de Bar", desc: "Sirve refrescos imaginarios.", shape: "counter", colors: ["#6b4a2a", "#4d3119"], price: 18, w: 2, h: 1, solid: true, canStack: true, height: 24 }),

  // --- Alfombras ---
  F({ id: "rug_red", name: "Alfombra Carmesí", desc: "Pisa con estilo.", shape: "rug", colors: ["#b03a2e", "#7e2a21"], price: 10, w: 3, h: 2, solid: false, flat: true, height: 0 }),
  F({ id: "rug_blue", name: "Alfombra Océano", desc: "Fresquita.", shape: "rug", colors: ["#2e6fb0", "#21527e"], price: 10, w: 3, h: 2, solid: false, flat: true, height: 0 }),
  F({ id: "rug_green", name: "Alfombra Jardín", desc: "Casi césped.", shape: "rug", colors: ["#3da354", "#2a7a3c"], price: 10, w: 3, h: 2, solid: false, flat: true, height: 0 }),

  // --- Plantas y luz ---
  F({ id: "plant_palm", name: "Palmera Maceta", desc: "Trocito de trópico.", shape: "plant_palm", colors: ["#2f9e44", "#b8722c"], price: 14, w: 1, h: 1, solid: true, height: 40 }),
  F({ id: "plant_flower", name: "Margaritas", desc: "Alegran la sala.", shape: "plant_flower", colors: ["#ffd43b", "#e8590c"], price: 7, w: 1, h: 1, solid: true, height: 20 }),
  F({ id: "lamp_classic", name: "Lámpara Clásica", desc: "Luz cálida de hotel.", shape: "lamp", colors: ["#f6d465", "#8a5a24"], price: 15, w: 1, h: 1, solid: true, height: 42 }),
  F({ id: "lamp_lava", name: "Lámpara de Lava", desc: "Hipnótica burbuja.", shape: "lava_lamp", colors: ["#e8590c", "#7d2ae8"], price: 20, w: 1, h: 1, solid: true, height: 26, small: true }),

  // --- Decoración grande ---
  F({ id: "bookshelf", name: "Librería Sabia", desc: "Libros que nadie lee.", shape: "bookshelf", colors: ["#7a5230", "#5d3d20"], price: 20, w: 1, h: 1, solid: true, height: 58 }),
  F({ id: "tv_retro", name: "Tele Retro", desc: "Solo da un canal.", shape: "tv", colors: ["#555c66", "#79d2e6"], price: 24, w: 1, h: 1, solid: true, height: 26, small: true }),
  F({ id: "crate", name: "Caja de Madera", desc: "¿Qué habrá dentro?", shape: "crate", colors: ["#9a6b38", "#744d25"], price: 4, w: 1, h: 1, solid: true, canStack: true, height: 20 }),
  F({ id: "fridge", name: "Nevera Polar", desc: "Refrescos infinitos.", shape: "fridge", colors: ["#d9e2ec", "#9fb3c8"], price: 30, w: 1, h: 1, solid: true, height: 52 }),

  // --- Pequeños / coleccionables ---
  F({ id: "duck", name: "Patito de Goma", desc: "Cuac.", shape: "duck", colors: ["#ffd43b", "#e8590c"], price: 3, w: 1, h: 1, solid: false, height: 10, small: true }),
  F({ id: "teddy", name: "Osito Pixel", desc: "Abrazable.", shape: "teddy", colors: ["#b08968", "#8a6850"], price: 12, w: 1, h: 1, solid: false, height: 16, small: true }),
  F({ id: "trophy", name: "Trofeo Dorado", desc: "Al mejor anfitrión.", shape: "trophy", colors: ["#f1c40f", "#b7950b"], price: 50, w: 1, h: 1, solid: false, height: 18, small: true }),
];

export const FURNI_BY_ID = new Map(FURNI_CATALOG.map((d) => [d.id, d]));

// Huella según rotación (rot 2 y 6 intercambian w/h)
export function footprint(def: FurniDef, rot: number): { w: number; h: number } {
  return rot % 4 === 2 ? { w: def.h, h: def.w } : { w: def.w, h: def.h };
}

export function footprintTiles(
  def: FurniDef,
  x: number,
  y: number,
  rot: number,
): Array<{ x: number; y: number }> {
  const { w, h } = footprint(def, rot);
  const tiles: Array<{ x: number; y: number }> = [];
  for (let dx = 0; dx < w; dx++)
    for (let dy = 0; dy < h; dy++) tiles.push({ x: x + dx, y: y + dy });
  return tiles;
}
