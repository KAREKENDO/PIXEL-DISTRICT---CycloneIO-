// Mini-rasterizador de pixel art: dibuja a resolución de arte (1px = 1 píxel
// de arte) y se escala x2 con 'nearest' en Pixi. Sin antialiasing: nitidez total.

export class Pix {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  w: number;
  h: number;

  constructor(w: number, h: number) {
    this.w = w;
    this.h = h;
    this.canvas = document.createElement("canvas");
    this.canvas.width = w;
    this.canvas.height = h;
    this.ctx = this.canvas.getContext("2d", { willReadFrequently: true })!;
  }

  px(x: number, y: number, c: string) {
    this.ctx.fillStyle = c;
    this.ctx.fillRect(Math.round(x), Math.round(y), 1, 1);
  }

  rect(x: number, y: number, w: number, h: number, c: string) {
    this.ctx.fillStyle = c;
    this.ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }

  /** Rectángulo con borde 1px más oscuro */
  rectO(x: number, y: number, w: number, h: number, c: string, edge?: string) {
    this.rect(x, y, w, h, c);
    const e = edge ?? shade(c, 0.62);
    this.rect(x, y, w, 1, e);
    this.rect(x, y + h - 1, w, 1, e);
    this.rect(x, y, 1, h, e);
    this.rect(x + w - 1, y, 1, h, e);
  }

  hline(x: number, y: number, w: number, c: string) {
    this.rect(x, y, w, 1, c);
  }
  vline(x: number, y: number, h: number, c: string) {
    this.rect(x, y, 1, h, c);
  }

  /** Rombo isométrico 2:1 relleno (centro cx,cy; halfW debe ser par) */
  diamond(cx: number, cy: number, halfW: number, c: string) {
    const halfH = halfW / 2;
    for (let r = 0; r < halfH; r++) {
      const span = halfW - 2 * r;
      this.rect(cx - span, cy - r - 1, span * 2, 1, c);
      this.rect(cx - span, cy + r, span * 2, 1, c);
    }
  }

  /**
   * Caja isométrica con rasterizado manual (bordes en escalera, sin AA).
   * (bx,by) = esquina frontal inferior. wPx/dPx = mitades de los lados en px
   * de arte sobre el eje x de pantalla (1 casilla = 16). hPx = altura.
   */
  isoBox(
    bx: number,
    by: number,
    wPx: number,
    dPx: number,
    hPx: number,
    c: { top: string; left: string; right: string },
  ) {
    wPx = Math.max(2, Math.round(wPx / 2) * 2);
    dPx = Math.max(2, Math.round(dPx / 2) * 2);
    // cara izquierda: de L(bx-d, by-d/2) a F(bx, by)
    for (let i = 0; i < dPx; i++) {
      const x = bx - dPx + i;
      const yTop = by - dPx / 2 + Math.floor(i / 2) + 1 - hPx;
      this.rect(x, yTop, 1, hPx, c.left);
    }
    // cara derecha: de F(bx,by) a R(bx+w, by-w/2)
    for (let i = 0; i < wPx; i++) {
      const x = bx + i;
      const yTop = by - Math.floor(i / 2) - hPx;
      this.rect(x, yTop, 1, hPx, c.right);
    }
    // cara superior: paralelogramo L'-F'-R'-B'
    const topY = by - hPx;
    for (let t = 0; t < wPx + dPx; t++) {
      const x = bx - dPx + t;
      // borde inferior: baja hacia F, sube hacia R
      const lower =
        t < dPx
          ? topY - dPx / 2 + Math.floor(t / 2) + 1
          : topY - Math.floor((t - dPx) / 2);
      // borde superior: sube hacia B desde L, baja hacia R desde B
      const upper =
        t < wPx
          ? topY - dPx / 2 - Math.floor(t / 2)
          : topY - dPx / 2 - wPx / 2 + Math.floor((t - wPx) / 2) + 1;
      if (lower >= upper) this.rect(x, upper, 1, lower - upper, c.top);
    }
  }

  /** Contorno automático: todo píxel transparente pegado a uno opaco se pinta */
  outline(color: string, alphaThreshold = 40) {
    const img = this.ctx.getImageData(0, 0, this.w, this.h);
    const a = img.data;
    const opaque = (x: number, y: number) =>
      x >= 0 && y >= 0 && x < this.w && y < this.h && a[(y * this.w + x) * 4 + 3] > alphaThreshold;
    const targets: Array<[number, number]> = [];
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        if (opaque(x, y)) continue;
        if (opaque(x - 1, y) || opaque(x + 1, y) || opaque(x, y - 1) || opaque(x, y + 1)) {
          targets.push([x, y]);
        }
      }
    }
    for (const [x, y] of targets) this.px(x, y, color);
  }
}

// ---- utilidades de color ----
export function shade(hex: string, factor: number): string {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.min(255, Math.round(((n >> 16) & 255) * factor));
  const g = Math.min(255, Math.round(((n >> 8) & 255) * factor));
  const b = Math.min(255, Math.round((n & 255) * factor));
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, "0")}`;
}

export function boxColors(base: string) {
  return { top: shade(base, 1.18), right: base, left: shade(base, 0.74) };
}

export const OUTLINE = "#221610";
