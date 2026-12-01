import { Application, Container, FederatedPointerEvent, Sprite } from "pixi.js";
import { FURNI_BY_ID, footprint, footprintTiles } from "../../../shared/src/furni";
import { isFloor } from "../../../shared/src/templates";
import type { AvatarState, FurniState, RoomMeta, SMsg } from "../../../shared/src/types";
import { furniTexture } from "../assets/furni";
import { floorTile, tileCursor, wallN, wallW } from "../assets/tiles";
import { depthOf, tileCenter, toScreen, toTile } from "../engine/iso";
import { net } from "../net";
import { AvatarEntity } from "./avatarSprite";

export interface SceneCallbacks {
  bubble(gx: number, gy: number, name: string, text: string, mine: boolean): void;
  toast(msg: string): void;
  context(gx: number, gy: number, items: Array<{ label: string; fn: () => void }>): void;
  roomChanged(meta: RoomMeta): void;
}

type Placement =
  | { mode: "place"; invId: number; defId: string; rot: number }
  | { mode: "move"; furniId: number; defId: string; rot: number };

export class RoomScene {
  world = new Container();
  private floorLayer = new Container();
  private objLayer = new Container();
  private cursor = new Sprite(tileCursor());
  private ghost = new Sprite();

  private app: Application;
  private cb: SceneCallbacks;

  meta: RoomMeta | null = null;
  private grid: string[] = [];
  private door = { x: 0, y: 0 };
  private you = "";
  private furni = new Map<number, { state: FurniState; sprite: Sprite }>();
  private avatars = new Map<string, AvatarEntity>();
  private seatMap = new Map<string, number>(); // "x,y" → offset real de asiento
  private placement: Placement | null = null;

  // gestión de arrastre de cámara
  private downAt: { gx: number; gy: number; wx: number; wy: number } | null = null;
  private panning = false;

  constructor(app: Application, cb: SceneCallbacks) {
    this.app = app;
    this.cb = cb;
    this.floorLayer.sortableChildren = true;
    this.objLayer.sortableChildren = true;
    this.cursor.anchor.set(0.5, 0);
    this.cursor.scale.set(2);
    this.cursor.visible = false;
    this.cursor.zIndex = 99999;
    this.ghost.alpha = 0.65;
    this.ghost.visible = false;
    this.world.addChild(this.floorLayer, this.objLayer);
    this.floorLayer.addChild(this.cursor);
    this.objLayer.addChild(this.ghost);
    app.stage.addChild(this.world);

    app.stage.eventMode = "static";
    app.stage.hitArea = { contains: () => true };
    app.stage.on("pointermove", (e) => this.onMove(e));
    app.stage.on("pointerdown", (e) => {
      if (e.button !== 0) return;
      this.downAt = { gx: e.global.x, gy: e.global.y, wx: this.world.x, wy: this.world.y };
      this.panning = false;
    });
    app.stage.on("pointerup", (e) => this.onUp(e));
    app.stage.on("pointerupoutside", () => (this.downAt = null));
    app.stage.on("rightclick", (e) => this.onRightClick(e));

    app.ticker.add(() => this.update());
    window.addEventListener("resize", () => this.center());

    // mensajes del servidor
    net.on("room", (m) => this.load(m as Extract<SMsg, { t: "room" }>));
    net.on("enter", (m) => {
      const msg = m as Extract<SMsg, { t: "enter" }>;
      if (!this.avatars.has(msg.avatar.id)) this.addAvatar(msg.avatar);
    });
    net.on("exit", (m) => {
      const msg = m as Extract<SMsg, { t: "exit" }>;
      this.avatars.get(msg.id)?.destroy();
      this.avatars.delete(msg.id);
    });
    net.on("steps", (m) => {
      const msg = m as Extract<SMsg, { t: "steps" }>;
      for (const move of msg.moves) this.avatars.get(move.id)?.pushStep(move);
    });
    net.on("chat", (m) => {
      const msg = m as Extract<SMsg, { t: "chat" }>;
      const ent = this.avatars.get(msg.id);
      if (!ent) return;
      const gx = this.world.x + ent.container.x;
      const gy = this.world.y + ent.container.y - 108;
      this.cb.bubble(gx, gy, msg.name, msg.text, msg.id === this.you);
    });
    net.on("action", (m) => {
      const msg = m as Extract<SMsg, { t: "action" }>;
      this.avatars.get(msg.id)?.setAction(msg.action, msg.dir);
    });
    net.on("look", (m) => {
      const msg = m as Extract<SMsg, { t: "look" }>;
      this.avatars.get(msg.id)?.applyLook(msg.look);
    });
    net.on("furni_add", (m) => {
      this.addFurni((m as Extract<SMsg, { t: "furni_add" }>).furni);
      this.rebuildSeatMap();
    });
    net.on("furni_del", (m) => {
      const id = (m as Extract<SMsg, { t: "furni_del" }>).id;
      this.furni.get(id)?.sprite.destroy();
      this.furni.delete(id);
      this.rebuildSeatMap();
    });
    net.on("furni_upd", (m) => {
      const f = (m as Extract<SMsg, { t: "furni_upd" }>).furni;
      const entry = this.furni.get(f.id);
      if (entry) {
        entry.state = f;
        this.styleFurniSprite(entry.sprite, f);
      }
      this.rebuildSeatMap();
    });
    net.on("style", (m) => {
      const msg = m as Extract<SMsg, { t: "style" }>;
      if (this.meta) {
        this.meta.floor = msg.floor;
        this.meta.wall = msg.wall;
        this.buildFloor();
      }
    });
    net.on("err", (m) => {
      const msg = (m as Extract<SMsg, { t: "err" }>).msg;
      if (msg !== "close") this.cb.toast(msg);
    });
  }

  get isOwner(): boolean {
    return this.meta !== null && net.user !== null && this.meta.ownerId === net.user.id;
  }

  // ---------- carga de sala ----------

  private load(msg: Extract<SMsg, { t: "room" }>) {
    for (const a of this.avatars.values()) a.destroy();
    this.avatars.clear();
    for (const f of this.furni.values()) f.sprite.destroy();
    this.furni.clear();
    this.cancelPlacement();

    this.meta = msg.meta;
    this.grid = msg.grid;
    this.door = msg.door;
    this.you = msg.you;
    this.buildFloor();
    for (const f of msg.furni) this.addFurni(f);
    for (const a of msg.avatars) this.addAvatar(a);
    this.rebuildSeatMap();
    this.center();
    this.cb.roomChanged(msg.meta);
  }

  private buildFloor() {
    if (!this.meta) return;
    this.floorLayer.removeChildren();
    this.floorLayer.addChild(this.cursor);
    const style = this.meta.floor;
    const wstyle = this.meta.wall;
    for (let y = 0; y < this.grid.length; y++) {
      for (let x = 0; x < this.grid[y].length; x++) {
        if (!isFloor(this.grid, x, y)) continue;
        const isDoor = x === this.door.x && y === this.door.y;
        const { sx, sy } = toScreen(x, y);
        const tile = new Sprite(floorTile(style, ((x + y) % 2) as 0 | 1, isDoor));
        tile.anchor.set(0.5, 0);
        tile.scale.set(2);
        tile.position.set(sx, sy);
        tile.zIndex = x + y;
        this.floorLayer.addChild(tile);

        if (!isFloor(this.grid, x, y - 1)) {
          const w = new Sprite(wallN(wstyle));
          w.scale.set(2);
          w.position.set(sx, sy - 100);
          w.zIndex = -1000 + x + y;
          if (isDoor) w.tint = 0x55505c;
          this.floorLayer.addChild(w);
        }
        if (!isFloor(this.grid, x - 1, y)) {
          const w = new Sprite(wallW(wstyle));
          w.scale.set(2);
          w.position.set(sx - 32, sy - 100);
          w.zIndex = -1000 + x + y;
          if (isDoor) w.tint = 0x55505c;
          this.floorLayer.addChild(w);
        }
      }
    }
  }

  private center() {
    if (this.grid.length === 0) return;
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (let y = 0; y < this.grid.length; y++) {
      for (let x = 0; x < this.grid[y].length; x++) {
        if (!isFloor(this.grid, x, y)) continue;
        const { sx, sy } = toScreen(x, y);
        minX = Math.min(minX, sx - 32);
        maxX = Math.max(maxX, sx + 32);
        minY = Math.min(minY, sy - 110);
        maxY = Math.max(maxY, sy + 40);
      }
    }
    this.world.position.set(
      (this.app.screen.width - (maxX - minX)) / 2 - minX,
      (this.app.screen.height - 70 - (maxY - minY)) / 2 - minY,
    );
  }

  // ---------- furni ----------

  private styleFurniSprite(sprite: Sprite, f: FurniState) {
    const def = FURNI_BY_ID.get(f.defId);
    if (!def) return;
    const ft = furniTexture(f.defId, f.rot);
    const { w: fw, h: fh } = footprint(def, f.rot);
    sprite.texture = ft.tex;
    sprite.anchor.set(ft.ax / ft.cw, ft.ay / ft.ch);
    sprite.scale.set(2);
    const { sx, sy } = toScreen(f.x + fw, f.y + fh);
    sprite.position.set(sx, sy - f.z * 2);
    sprite.zIndex = def.flat
      ? depthOf(f.x, f.y, 0.4)
      : depthOf(f.x + fw - 1, f.y + fh - 1, 1, f.z + def.height);
  }

  private addFurni(f: FurniState) {
    const sprite = new Sprite();
    this.styleFurniSprite(sprite, f);
    this.objLayer.addChild(sprite);
    this.furni.set(f.id, { state: f, sprite });
  }

  private rebuildSeatMap() {
    this.seatMap.clear();
    for (const { state } of this.furni.values()) {
      const def = FURNI_BY_ID.get(state.defId);
      if (!def?.canSit) continue;
      for (const t of footprintTiles(def, state.x, state.y, state.rot)) {
        this.seatMap.set(`${t.x},${t.y}`, (state.z + (def.sitHeight ?? 0)) * 2);
      }
    }
  }

  private furniAtTile(x: number, y: number): FurniState[] {
    const out: FurniState[] = [];
    for (const { state } of this.furni.values()) {
      const def = FURNI_BY_ID.get(state.defId);
      if (!def) continue;
      for (const t of footprintTiles(def, state.x, state.y, state.rot)) {
        if (t.x === x && t.y === y) {
          out.push(state);
          break;
        }
      }
    }
    return out.sort((a, b) => b.z - a.z);
  }

  // ---------- avatares ----------

  private addAvatar(state: AvatarState) {
    const ent = new AvatarEntity(state);
    this.objLayer.addChild(ent.container);
    this.avatars.set(state.id, ent);
  }

  // ---------- colocación ----------

  beginPlace(invId: number, defId: string) {
    this.placement = { mode: "place", invId, defId, rot: 2 };
    this.refreshGhost();
  }

  beginMove(furniId: number) {
    const entry = this.furni.get(furniId);
    if (!entry) return;
    this.placement = { mode: "move", furniId, defId: entry.state.defId, rot: entry.state.rot };
    this.refreshGhost();
  }

  rotatePlacement() {
    if (!this.placement) return;
    this.placement.rot = (this.placement.rot + 2) % 8;
    this.refreshGhost();
  }

  cancelPlacement() {
    this.placement = null;
    this.ghost.visible = false;
  }

  get placing(): boolean {
    return this.placement !== null;
  }

  private refreshGhost() {
    if (!this.placement) return;
    const ft = furniTexture(this.placement.defId, this.placement.rot);
    this.ghost.texture = ft.tex;
    this.ghost.anchor.set(ft.ax / ft.cw, ft.ay / ft.ch);
    this.ghost.scale.set(2);
    this.ghost.visible = true;
  }

  private ghostAt(x: number, y: number) {
    if (!this.placement) return;
    const def = FURNI_BY_ID.get(this.placement.defId);
    if (!def) return;
    const { w: fw, h: fh } = footprint(def, this.placement.rot);
    const valid = footprintTiles(def, x, y, this.placement.rot).every((t) =>
      isFloor(this.grid, t.x, t.y),
    );
    const { sx, sy } = toScreen(x + fw, y + fh);
    this.ghost.position.set(sx, sy);
    this.ghost.tint = valid ? 0xffffff : 0xff7070;
    this.ghost.zIndex = depthOf(x + fw - 1, y + fh - 1, 1, def.height);
  }

  // ---------- entrada ----------

  private tileFromEvent(e: FederatedPointerEvent): { x: number; y: number } {
    const local = this.world.toLocal(e.global);
    return toTile(local.x, local.y);
  }

  private onMove(e: FederatedPointerEvent) {
    if (this.downAt && (e.buttons & 1) !== 0) {
      const dx = e.global.x - this.downAt.gx;
      const dy = e.global.y - this.downAt.gy;
      if (this.panning || Math.abs(dx) + Math.abs(dy) > 12) {
        this.panning = true;
        this.world.position.set(this.downAt.wx + dx, this.downAt.wy + dy);
        return;
      }
    }
    const { x, y } = this.tileFromEvent(e);
    const onFloor = isFloor(this.grid, x, y);
    this.cursor.visible = onFloor;
    if (onFloor) {
      const { sx, sy } = toScreen(x, y);
      this.cursor.position.set(sx, sy);
      this.cursor.zIndex = 9999;
    }
    if (this.placement) {
      this.ghost.visible = onFloor;
      if (onFloor) this.ghostAt(x, y);
    }
  }

  private onUp(e: FederatedPointerEvent) {
    const wasPanning = this.panning;
    this.downAt = null;
    this.panning = false;
    if (wasPanning || e.button !== 0) return;
    const { x, y } = this.tileFromEvent(e);
    if (!isFloor(this.grid, x, y)) return;
    if (this.placement) {
      if (this.placement.mode === "place") {
        net.send({ t: "place", invId: this.placement.invId, x, y, rot: this.placement.rot });
      } else {
        net.send({ t: "movefurni", furniId: this.placement.furniId, x, y });
      }
      this.cancelPlacement();
      return;
    }
    net.send({ t: "move", x, y });
  }

  private onRightClick(e: FederatedPointerEvent) {
    if (this.placement) {
      this.cancelPlacement();
      return;
    }
    if (!this.isOwner) return;
    const { x, y } = this.tileFromEvent(e);
    const here = this.furniAtTile(x, y);
    if (here.length === 0) return;
    const f = here[0];
    const def = FURNI_BY_ID.get(f.defId);
    this.cb.context(e.global.x, e.global.y, [
      { label: `↻ Girar ${def?.name ?? ""}`, fn: () => net.send({ t: "rotate", furniId: f.id }) },
      { label: "✥ Mover", fn: () => this.beginMove(f.id) },
      { label: "⬇ Recoger", fn: () => net.send({ t: "pickup", furniId: f.id }) },
    ]);
  }

  // ---------- bucle ----------

  private update() {
    const now = performance.now();
    for (const ent of this.avatars.values()) {
      ent.sitOffset = this.seatMap.get(`${ent.state.x},${ent.state.y}`) ?? 0;
      ent.update(now);
    }
  }
}
