// A* en rejilla con 8 direcciones y regla anti-esquina:
// un movimiento diagonal exige que las dos casillas ortogonales estén libres.
export interface PathPoint {
  x: number;
  y: number;
}

/**
 * @param walkable (x,y) => se puede atravesar (sin contar el destino)
 * @param canStop (x,y) => se puede terminar ahí (asientos: sí parar, no atravesar)
 */
export function findPath(
  w: number,
  h: number,
  from: PathPoint,
  to: PathPoint,
  walkable: (x: number, y: number) => boolean,
  canStop: (x: number, y: number) => boolean,
): PathPoint[] | null {
  if (from.x === to.x && from.y === to.y) return [];
  if (to.x < 0 || to.y < 0 || to.x >= w || to.y >= h) return null;
  if (!canStop(to.x, to.y)) return null;

  const idx = (x: number, y: number) => y * w + x;
  const passable = (x: number, y: number) =>
    x >= 0 && y >= 0 && x < w && y < h &&
    (walkable(x, y) || (x === to.x && y === to.y));

  const open = new Map<number, { x: number; y: number; g: number; f: number; parent: number }>();
  const closed = new Set<number>();
  const hCost = (x: number, y: number) => {
    const dx = Math.abs(x - to.x);
    const dy = Math.abs(y - to.y);
    return Math.max(dx, dy) + 0.41 * Math.min(dx, dy);
  };
  const startI = idx(from.x, from.y);
  open.set(startI, { x: from.x, y: from.y, g: 0, f: hCost(from.x, from.y), parent: -1 });
  const all = new Map(open);

  const NEIGH = [
    [0, -1], [1, 0], [0, 1], [-1, 0],
    [1, -1], [1, 1], [-1, 1], [-1, -1],
  ];

  let guard = w * h * 4;
  while (open.size > 0 && guard-- > 0) {
    let bestKey = -1;
    let best: { x: number; y: number; g: number; f: number; parent: number } | null = null;
    for (const [k, n] of open) {
      if (!best || n.f < best.f) {
        best = n;
        bestKey = k;
      }
    }
    if (!best) break;
    open.delete(bestKey);
    closed.add(bestKey);

    if (best.x === to.x && best.y === to.y) {
      const path: PathPoint[] = [];
      let cur = bestKey;
      while (cur !== startI) {
        const n = all.get(cur)!;
        path.push({ x: n.x, y: n.y });
        cur = n.parent;
      }
      return path.reverse();
    }

    for (const [dx, dy] of NEIGH) {
      const nx = best.x + dx;
      const ny = best.y + dy;
      const ni = idx(nx, ny);
      if (closed.has(ni) || !passable(nx, ny)) continue;
      // anti-esquina en diagonales
      if (dx !== 0 && dy !== 0) {
        if (!passable(best.x + dx, best.y) || !passable(best.x, best.y + dy)) continue;
      }
      const g = best.g + (dx !== 0 && dy !== 0 ? 1.41 : 1);
      const existing = open.get(ni) ?? all.get(ni);
      if (existing && existing.g <= g) continue;
      const node = { x: nx, y: ny, g, f: g + hCost(nx, ny), parent: bestKey };
      open.set(ni, node);
      all.set(ni, node);
    }
  }
  return null;
}
