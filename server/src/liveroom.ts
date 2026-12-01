import { TICK_MS, WALK_MS, dirFromDelta, CHAT_MAX_LEN } from "../../shared/src/constants";
import { FURNI_BY_ID, footprintTiles, type FurniDef } from "../../shared/src/furni";
import { findPath, type PathPoint } from "../../shared/src/pathfind";
import { TEMPLATES_BY_ID, isFloor, FLOOR_STYLES, WALL_STYLES, type RoomTemplate } from "../../shared/src/templates";
import type { AvatarState, FurniState, RoomMeta, SMsg } from "../../shared/src/types";
import { sanitizeLook } from "../../shared/src/looks";
import type { AvatarLook } from "../../shared/src/types";
import { Inventory, RoomItems, Rooms, Users } from "./db";
import type { Conn } from "./hotel";

interface LiveAvatar {
  state: AvatarState;
  path: PathPoint[];
  lastStep: number;
  conn: Conn;
}

export class LiveRoom {
  meta: RoomMeta;
  template: RoomTemplate;
  furni = new Map<number, FurniState>();
  avatars = new Map<string, LiveAvatar>();
  private timer: ReturnType<typeof setInterval> | null = null;
  private onEmpty: () => void;

  constructor(meta: RoomMeta, onEmpty: () => void) {
    this.meta = meta;
    this.onEmpty = onEmpty;
    this.template = TEMPLATES_BY_ID.get(meta.template) ?? TEMPLATES_BY_ID.get("small")!;
    for (const f of RoomItems.forRoom(meta.id)) this.furni.set(f.id, f);
  }

  get gridW() {
    return this.template.grid[0].length;
  }
  get gridH() {
    return this.template.grid.length;
  }

  private def(f: FurniState): FurniDef | undefined {
    return FURNI_BY_ID.get(f.defId);
  }

  /** Furni (no planos) cuya huella cubre la casilla */
  private furniAt(x: number, y: number, ignoreId?: number): FurniState[] {
    const out: FurniState[] = [];
    for (const f of this.furni.values()) {
      if (f.id === ignoreId) continue;
      const d = this.def(f);
      if (!d || d.flat) continue;
      for (const t of footprintTiles(d, f.x, f.y, f.rot)) {
        if (t.x === x && t.y === y) {
          out.push(f);
          break;
        }
      }
    }
    return out;
  }

  private seatAt(x: number, y: number): FurniState | null {
    for (const f of this.furniAt(x, y)) {
      const d = this.def(f);
      if (d?.canSit) return f;
    }
    return null;
  }

  private isBlocked(x: number, y: number): boolean {
    for (const f of this.furniAt(x, y)) {
      const d = this.def(f);
      if (d?.solid && !d.canSit) return true;
      if (d?.canSit) return true; // los asientos no se atraviesan
    }
    return false;
  }

  private canStopAt(x: number, y: number): boolean {
    if (!isFloor(this.template.grid, x, y)) return false;
    for (const f of this.furniAt(x, y)) {
      const d = this.def(f);
      if (d?.solid && !d.canSit) return false;
    }
    return true;
  }

  private walkable = (x: number, y: number) =>
    isFloor(this.template.grid, x, y) && !this.isBlocked(x, y);

  // ---------- ciclo de vida ----------

  join(conn: Conn) {
    const door = this.template.door;
    const state: AvatarState = {
      id: String(conn.user.id),
      userId: conn.user.id,
      name: conn.user.name,
      x: door.x,
      y: door.y,
      dir: 3,
      action: "stand",
      look: conn.user.look,
    };
    const avatar: LiveAvatar = { state, path: [], lastStep: 0, conn };
    this.broadcast({ t: "enter", avatar: state });
    this.avatars.set(state.id, avatar);
    conn.send({
      t: "room",
      meta: this.meta,
      grid: this.template.grid,
      door: this.template.door,
      furni: [...this.furni.values()],
      avatars: [...this.avatars.values()].map((a) => a.state),
      you: state.id,
    });
    if (!this.timer) this.timer = setInterval(() => this.tick(), TICK_MS);
  }

  leave(conn: Conn) {
    const id = String(conn.user.id);
    if (!this.avatars.delete(id)) return;
    this.broadcast({ t: "exit", id });
    if (this.avatars.size === 0) {
      if (this.timer) clearInterval(this.timer);
      this.timer = null;
      this.onEmpty();
    }
  }

  broadcast(msg: SMsg, exceptId?: string) {
    const raw = JSON.stringify(msg);
    for (const a of this.avatars.values()) {
      if (a.state.id !== exceptId) a.conn.sendRaw(raw);
    }
  }

  // ---------- movimiento ----------

  requestMove(conn: Conn, x: number, y: number) {
    const av = this.avatars.get(String(conn.user.id));
    if (!av) return;
    x = Math.floor(x);
    y = Math.floor(y);
    if (x === av.state.x && y === av.state.y) return;
    const path = findPath(
      this.gridW,
      this.gridH,
      { x: av.state.x, y: av.state.y },
      { x, y },
      this.walkable,
      (tx, ty) => this.canStopAt(tx, ty),
    );
    if (!path || path.length === 0) return;
    av.path = path;
    av.lastStep = 0; // paso inmediato en el próximo tick
  }

  private tick() {
    const now = Date.now();
    const moves: SMsg & { t: "steps" } = { t: "steps", moves: [] };
    for (const av of this.avatars.values()) {
      if (av.path.length === 0) continue;
      if (now - av.lastStep < WALK_MS * 0.97) continue;
      const next = av.path.shift()!;
      av.state.dir = dirFromDelta(next.x - av.state.x, next.y - av.state.y);
      av.state.x = next.x;
      av.state.y = next.y;
      av.lastStep = now;
      if (av.path.length > 0) {
        av.state.action = "walk";
      } else {
        const seat = this.seatAt(next.x, next.y);
        if (seat) {
          av.state.action = "sit";
          av.state.dir = seat.rot;
        } else {
          av.state.action = "stand";
        }
      }
      moves.moves.push({
        id: av.state.id,
        x: av.state.x,
        y: av.state.y,
        dir: av.state.dir,
        action: av.state.action,
      });
    }
    if (moves.moves.length > 0) this.broadcast(moves);
  }

  // ---------- chat y acciones ----------

  chat(conn: Conn, text: string) {
    const now = Date.now();
    if (now - conn.lastChat < 400) return;
    conn.lastChat = now;
    const clean = text.trim().slice(0, CHAT_MAX_LEN);
    if (!clean) return;
    this.broadcast({ t: "chat", id: String(conn.user.id), name: conn.user.name, text: clean });
  }

  action(conn: Conn, action: "wave" | "dance" | "stop") {
    const av = this.avatars.get(String(conn.user.id));
    if (!av || av.path.length > 0) return;
    if (action === "dance") av.state.action = "dance";
    if (action === "stop" && av.state.action === "dance") av.state.action = "stand";
    const out = action === "wave" ? "wave" : av.state.action;
    this.broadcast({ t: "action", id: av.state.id, action: out, dir: av.state.dir });
  }

  setLook(conn: Conn, look: AvatarLook) {
    const clean = sanitizeLook(look);
    conn.user.look = clean;
    Users.setLook(conn.user.id, clean);
    const av = this.avatars.get(String(conn.user.id));
    if (av) {
      av.state.look = clean;
      this.broadcast({ t: "look", id: av.state.id, look: clean });
    }
  }

  // ---------- furni ----------

  private isOwner(conn: Conn): boolean {
    return conn.user.id === this.meta.ownerId;
  }

  /** Valida colocación; devuelve z calculada o null si no se puede */
  private placementZ(def: FurniDef, x: number, y: number, rot: number, ignoreId?: number): number | null {
    const tiles = footprintTiles(def, x, y, rot);
    for (const t of tiles) {
      if (!isFloor(this.template.grid, t.x, t.y)) return null;
      if (def.solid && t.x === this.template.door.x && t.y === this.template.door.y) return null;
    }
    if (def.flat) {
      for (const f of this.furni.values()) {
        if (f.id === ignoreId) continue;
        const d = this.def(f);
        if (!d?.flat) continue;
        for (const a of footprintTiles(d, f.x, f.y, f.rot))
          for (const b of tiles) if (a.x === b.x && a.y === b.y) return null;
      }
      return 0;
    }
    if (def.small) {
      const at = this.furniAt(x, y, ignoreId);
      if (at.length === 0) return 0;
      const stackBase = at
        .filter((f) => this.def(f)?.canStack)
        .sort((a, b) => b.z - a.z)[0];
      if (!stackBase) return null;
      const baseDef = this.def(stackBase)!;
      const top = stackBase.z + baseDef.height;
      // que no haya ya otro objeto a esa altura en la casilla
      for (const f of at) if (f !== stackBase && f.z >= top) return null;
      return top;
    }
    for (const t of tiles) {
      if (this.furniAt(t.x, t.y, ignoreId).length > 0) return null;
    }
    return 0;
  }

  placeFurni(conn: Conn, invId: number, x: number, y: number, rot: number) {
    if (!this.isOwner(conn)) return conn.send({ t: "err", msg: "Solo el dueño decora la sala" });
    const item = Inventory.get(invId, conn.user.id);
    if (!item) return conn.send({ t: "err", msg: "Ese objeto no está en tu inventario" });
    const def = FURNI_BY_ID.get(item.defId);
    if (!def) return;
    rot = ((Math.floor(rot / 2) * 2) % 8 + 8) % 8;
    const z = this.placementZ(def, x, y, rot);
    if (z === null) return conn.send({ t: "err", msg: "Ahí no cabe" });
    Inventory.remove(item.id);
    const f = RoomItems.add(this.meta.id, def.id, x, y, rot, z);
    this.furni.set(f.id, f);
    this.broadcast({ t: "furni_add", furni: f });
    this.refreshSeated();
  }

  pickupFurni(conn: Conn, furniId: number) {
    if (!this.isOwner(conn)) return;
    const f = this.furni.get(furniId);
    if (!f) return;
    this.furni.delete(furniId);
    RoomItems.remove(furniId);
    Inventory.add(conn.user.id, f.defId);
    this.broadcast({ t: "furni_del", id: furniId });
    this.refreshSeated();
  }

  rotateFurni(conn: Conn, furniId: number) {
    if (!this.isOwner(conn)) return;
    const f = this.furni.get(furniId);
    const def = f && this.def(f);
    if (!f || !def) return;
    const newRot = (f.rot + 2) % 8;
    if (this.placementZ(def, f.x, f.y, newRot, f.id) === null)
      return conn.send({ t: "err", msg: "No se puede girar ahí" });
    f.rot = newRot;
    RoomItems.update(f);
    this.broadcast({ t: "furni_upd", furni: f });
    this.refreshSeated();
  }

  moveFurni(conn: Conn, furniId: number, x: number, y: number) {
    if (!this.isOwner(conn)) return;
    const f = this.furni.get(furniId);
    const def = f && this.def(f);
    if (!f || !def) return;
    const z = this.placementZ(def, x, y, f.rot, f.id);
    if (z === null) return conn.send({ t: "err", msg: "Ahí no cabe" });
    f.x = x;
    f.y = y;
    f.z = z;
    RoomItems.update(f);
    this.broadcast({ t: "furni_upd", furni: f });
    this.refreshSeated();
  }

  setStyle(conn: Conn, floor?: number, wall?: number) {
    if (!this.isOwner(conn)) return;
    const fl = Math.max(0, Math.min(FLOOR_STYLES.length - 1, Math.floor(floor ?? this.meta.floor)));
    const wa = Math.max(0, Math.min(WALL_STYLES.length - 1, Math.floor(wall ?? this.meta.wall)));
    this.meta.floor = fl;
    this.meta.wall = wa;
    Rooms.setStyle(this.meta.id, fl, wa);
    this.broadcast({ t: "style", floor: fl, wall: wa });
  }

  /** Tras cambiar furni: corrige avatares sentados/de pie */
  private refreshSeated() {
    const fixes: Array<{ id: string; x: number; y: number; dir: number; action: AvatarState["action"] }> = [];
    for (const av of this.avatars.values()) {
      if (av.path.length > 0) continue;
      const seat = this.seatAt(av.state.x, av.state.y);
      const should = seat ? "sit" : av.state.action === "sit" ? "stand" : av.state.action;
      const dir = seat ? seat.rot : av.state.dir;
      if (should !== av.state.action || dir !== av.state.dir) {
        av.state.action = should;
        av.state.dir = dir;
        fixes.push({ id: av.state.id, x: av.state.x, y: av.state.y, dir, action: should });
      }
    }
    if (fixes.length > 0) this.broadcast({ t: "steps", moves: fixes });
  }
}
