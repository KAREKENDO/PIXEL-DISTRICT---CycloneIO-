import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { randomLook } from "../../shared/src/looks";
import { CREDITS_START } from "../../shared/src/constants";
import type { AvatarLook, FurniState, InventoryItem, RoomMeta } from "../../shared/src/types";

const here = dirname(fileURLToPath(import.meta.url));
const dataDir = join(here, "..", "data");
mkdirSync(dataDir, { recursive: true });

export const db = new DatabaseSync(join(dataDir, "hotel.db"));

db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;

  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT UNIQUE NOT NULL COLLATE NOCASE,
    passhash TEXT NOT NULL,
    credits INTEGER NOT NULL DEFAULT 0,
    look TEXT NOT NULL,
    created INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS sessions (
    token TEXT PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id),
    created INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS rooms (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    owner_id INTEGER NOT NULL REFERENCES users(id),
    name TEXT NOT NULL,
    template TEXT NOT NULL,
    floor INTEGER NOT NULL DEFAULT 0,
    wall INTEGER NOT NULL DEFAULT 0,
    created INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS room_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    room_id INTEGER NOT NULL REFERENCES rooms(id),
    def_id TEXT NOT NULL,
    x INTEGER NOT NULL,
    y INTEGER NOT NULL,
    rot INTEGER NOT NULL DEFAULT 0,
    z INTEGER NOT NULL DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS inventory (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id),
    def_id TEXT NOT NULL
  );
`);

export interface DbUser {
  id: number;
  name: string;
  passhash: string;
  credits: number;
  look: AvatarLook;
}

function rowToUser(r: Record<string, unknown>): DbUser {
  return {
    id: Number(r.id),
    name: String(r.name),
    passhash: String(r.passhash),
    credits: Number(r.credits),
    look: JSON.parse(String(r.look)) as AvatarLook,
  };
}

export const Users = {
  byName(name: string): DbUser | null {
    const r = db.prepare("SELECT * FROM users WHERE name = ?").get(name);
    return r ? rowToUser(r as Record<string, unknown>) : null;
  },
  byId(id: number): DbUser | null {
    const r = db.prepare("SELECT * FROM users WHERE id = ?").get(id);
    return r ? rowToUser(r as Record<string, unknown>) : null;
  },
  create(name: string, passhash: string, look: AvatarLook): DbUser {
    const res = db
      .prepare("INSERT INTO users (name, passhash, credits, look, created) VALUES (?,?,?,?,?)")
      .run(name, passhash, CREDITS_START, JSON.stringify(look), Date.now());
    return Users.byId(Number(res.lastInsertRowid))!;
  },
  setCredits(id: number, credits: number) {
    db.prepare("UPDATE users SET credits = ? WHERE id = ?").run(credits, id);
  },
  addCredits(id: number, delta: number): number {
    db.prepare("UPDATE users SET credits = credits + ? WHERE id = ?").run(delta, id);
    return Number(db.prepare("SELECT credits FROM users WHERE id = ?").get(id)!.credits);
  },
  setLook(id: number, look: AvatarLook) {
    db.prepare("UPDATE users SET look = ? WHERE id = ?").run(JSON.stringify(look), id);
  },
};

export const Sessions = {
  create(userId: number): string {
    const token = crypto.randomUUID() + crypto.randomUUID();
    db.prepare("INSERT INTO sessions (token, user_id, created) VALUES (?,?,?)").run(
      token,
      userId,
      Date.now(),
    );
    return token;
  },
  resolve(token: string): DbUser | null {
    const r = db.prepare("SELECT user_id FROM sessions WHERE token = ?").get(token);
    return r ? Users.byId(Number(r.user_id)) : null;
  },
};

export const Rooms = {
  meta(id: number): RoomMeta | null {
    const r = db
      .prepare(
        `SELECT r.*, u.name AS owner_name FROM rooms r JOIN users u ON u.id = r.owner_id WHERE r.id = ?`,
      )
      .get(id);
    if (!r) return null;
    return {
      id: Number(r.id),
      name: String(r.name),
      ownerId: Number(r.owner_id),
      ownerName: String(r.owner_name),
      template: String(r.template),
      floor: Number(r.floor),
      wall: Number(r.wall),
    };
  },
  all(): RoomMeta[] {
    const rows = db
      .prepare(
        `SELECT r.id FROM rooms r ORDER BY (r.owner_id = 1) DESC, r.id ASC`,
      )
      .all();
    return rows.map((r) => Rooms.meta(Number((r as Record<string, unknown>).id))!);
  },
  countByOwner(ownerId: number): number {
    return Number(
      db.prepare("SELECT COUNT(*) AS c FROM rooms WHERE owner_id = ?").get(ownerId)!.c,
    );
  },
  create(ownerId: number, name: string, template: string): RoomMeta {
    const res = db
      .prepare("INSERT INTO rooms (owner_id, name, template, created) VALUES (?,?,?,?)")
      .run(ownerId, name, template, Date.now());
    return Rooms.meta(Number(res.lastInsertRowid))!;
  },
  setStyle(id: number, floor: number, wall: number) {
    db.prepare("UPDATE rooms SET floor = ?, wall = ? WHERE id = ?").run(floor, wall, id);
  },
};

export const RoomItems = {
  forRoom(roomId: number): FurniState[] {
    return (db.prepare("SELECT * FROM room_items WHERE room_id = ?").all(roomId) as Array<
      Record<string, unknown>
    >).map((r) => ({
      id: Number(r.id),
      defId: String(r.def_id),
      x: Number(r.x),
      y: Number(r.y),
      rot: Number(r.rot),
      z: Number(r.z),
    }));
  },
  add(roomId: number, defId: string, x: number, y: number, rot: number, z: number): FurniState {
    const res = db
      .prepare("INSERT INTO room_items (room_id, def_id, x, y, rot, z) VALUES (?,?,?,?,?,?)")
      .run(roomId, defId, x, y, rot, z);
    return { id: Number(res.lastInsertRowid), defId, x, y, rot, z };
  },
  update(f: FurniState) {
    db.prepare("UPDATE room_items SET x=?, y=?, rot=?, z=? WHERE id=?").run(
      f.x,
      f.y,
      f.rot,
      f.z,
      f.id,
    );
  },
  remove(id: number) {
    db.prepare("DELETE FROM room_items WHERE id = ?").run(id);
  },
};

export const Inventory = {
  forUser(userId: number): InventoryItem[] {
    return (db.prepare("SELECT * FROM inventory WHERE user_id = ?").all(userId) as Array<
      Record<string, unknown>
    >).map((r) => ({ id: Number(r.id), defId: String(r.def_id) }));
  },
  get(invId: number, userId: number): InventoryItem | null {
    const r = db.prepare("SELECT * FROM inventory WHERE id = ? AND user_id = ?").get(invId, userId);
    return r ? { id: Number(r.id), defId: String(r.def_id) } : null;
  },
  add(userId: number, defId: string): InventoryItem {
    const res = db.prepare("INSERT INTO inventory (user_id, def_id) VALUES (?,?)").run(
      userId,
      defId,
    );
    return { id: Number(res.lastInsertRowid), defId };
  },
  remove(id: number) {
    db.prepare("DELETE FROM inventory WHERE id = ?").run(id);
  },
};

// ---- Seed: usuario sistema + salas públicas amuebladas ----
export function seed() {
  if (Users.byName("Hotel")) return;
  const hotel = Users.create("Hotel", "!", randomLook());

  const plaza = Rooms.create(hotel.id, "Plaza Central", "large");
  Rooms.setStyle(plaza.id, 2, 0);
  const p = (def: string, x: number, y: number, rot = 0, z = 0) =>
    RoomItems.add(plaza.id, def, x, y, rot, z);
  p("rug_red", 5, 4, 0);
  p("plant_palm", 0, 11);
  p("plant_palm", 13, 11);
  p("plant_palm", 13, 0);
  p("lamp_classic", 0, 0);
  p("sofa_red", 2, 10, 4);
  p("sofa_blue", 10, 10, 4);
  p("chair_wood", 1, 5, 2);
  p("chair_wood", 1, 6, 2);
  p("plant_flower", 12, 5);
  p("duck", 6, 5, 0, 0);
  p("trophy", 7, 0, 4);

  const cafe = Rooms.create(hotel.id, "Café Pixel", "medium");
  Rooms.setStyle(cafe.id, 0, 1);
  const c = (def: string, x: number, y: number, rot = 0, z = 0) =>
    RoomItems.add(cafe.id, def, x, y, rot, z);
  c("table_wood", 2, 3, 0);
  c("chair_red", 1, 3, 2);
  c("chair_red", 1, 4, 2);
  c("chair_blue", 4, 3, 6);
  c("chair_blue", 4, 4, 6);
  c("counter", 6, 8, 0);
  c("stool_bar", 6, 7, 4);
  c("stool_bar", 7, 7, 4);
  c("fridge", 9, 9);
  c("lamp_classic", 9, 0);
  c("plant_flower", 0, 9);
  c("duck", 2, 3, 0, 20);

  const chill = Rooms.create(hotel.id, "Sala Chill", "lshape");
  Rooms.setStyle(chill.id, 3, 2);
  const s = (def: string, x: number, y: number, rot = 0, z = 0) =>
    RoomItems.add(chill.id, def, x, y, rot, z);
  s("rug_blue", 1, 6, 0);
  s("sofa_blue", 1, 5, 4);
  s("tv_retro", 2, 9, 0);
  s("lamp_lava", 0, 9);
  s("teddy", 5, 5);
  s("bookshelf", 0, 11);
  s("bookshelf", 1, 11);
  s("plant_palm", 11, 11);
  s("table_small", 2, 7);
  s("duck", 2, 7, 0, 18);

  console.log("[db] Seed creado: salas públicas listas");
}
