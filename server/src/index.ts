import express from "express";
import { createServer } from "node:http";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { WebSocketServer } from "ws";
import { CREDITS_PER_MIN } from "../../shared/src/constants";
import { FURNI_BY_ID } from "../../shared/src/furni";
import { TEMPLATES_BY_ID } from "../../shared/src/templates";
import { randomLook } from "../../shared/src/looks";
import type { CMsg, RoomListing } from "../../shared/src/types";
import {
  hashPassword,
  publicUser,
  requireAuth,
  userFromToken,
  verifyPassword,
  VALID_NAME,
  type AuthedRequest,
} from "./auth";
import { Inventory, Rooms, Sessions, Users, seed } from "./db";
import { Hotel } from "./hotel";

const PORT = 3060;
seed();

const hotel = new Hotel();
const app = express();
app.use(express.json());

// ---------- Auth ----------
app.post("/api/register", (req, res) => {
  const { name, pass } = req.body ?? {};
  if (typeof name !== "string" || !VALID_NAME.test(name))
    return res.status(400).json({ error: "Nombre: 3-16 letras, números o _" });
  if (typeof pass !== "string" || pass.length < 4)
    return res.status(400).json({ error: "Contraseña: mínimo 4 caracteres" });
  if (Users.byName(name)) return res.status(409).json({ error: "Ese nombre ya existe" });
  const user = Users.create(name, hashPassword(pass), randomLook());
  const token = Sessions.create(user.id);
  res.json({ token, user: publicUser(user) });
});

app.post("/api/login", (req, res) => {
  const { name, pass } = req.body ?? {};
  const user = typeof name === "string" ? Users.byName(name) : null;
  if (!user || user.passhash === "!" || !verifyPassword(String(pass ?? ""), user.passhash))
    return res.status(401).json({ error: "Nombre o contraseña incorrectos" });
  const token = Sessions.create(user.id);
  res.json({ token, user: publicUser(user) });
});

app.get("/api/me", requireAuth, (req: AuthedRequest, res) => {
  res.json({ user: publicUser(req.user!) });
});

// ---------- Salas ----------
app.get("/api/rooms", requireAuth, (req: AuthedRequest, res) => {
  const list: RoomListing[] = Rooms.all().map((m) => ({ ...m, users: hotel.occupancy(m.id) }));
  res.json({ rooms: list });
});

app.post("/api/rooms", requireAuth, (req: AuthedRequest, res) => {
  const { name, template } = req.body ?? {};
  const clean = String(name ?? "").trim().slice(0, 24);
  if (clean.length < 3) return res.status(400).json({ error: "Nombre de sala: mínimo 3 letras" });
  if (!TEMPLATES_BY_ID.has(String(template)))
    return res.status(400).json({ error: "Plantilla no válida" });
  if (Rooms.countByOwner(req.user!.id) >= 5)
    return res.status(400).json({ error: "Máximo 5 salas por usuario" });
  res.json({ room: Rooms.create(req.user!.id, clean, String(template)) });
});

// ---------- Catálogo / inventario ----------
app.post("/api/buy", requireAuth, (req: AuthedRequest, res) => {
  const def = FURNI_BY_ID.get(String(req.body?.defId));
  if (!def) return res.status(400).json({ error: "Ese artículo no existe" });
  const user = Users.byId(req.user!.id)!;
  if (user.credits < def.price) return res.status(400).json({ error: "Créditos insuficientes" });
  Users.setCredits(user.id, user.credits - def.price);
  const item = Inventory.add(user.id, def.id);
  res.json({ credits: user.credits - def.price, item });
});

app.get("/api/inventory", requireAuth, (req: AuthedRequest, res) => {
  res.json({ items: Inventory.forUser(req.user!.id) });
});

// ---------- Producción: servir cliente compilado si existe ----------
const here = dirname(fileURLToPath(import.meta.url));
const dist = join(here, "..", "..", "client", "dist");
if (existsSync(dist)) {
  app.use(express.static(dist));
}

// ---------- WebSocket ----------
const server = createServer(app);
const wss = new WebSocketServer({ noServer: true });

server.on("upgrade", (req, socket, head) => {
  const url = new URL(req.url ?? "/", "http://localhost");
  if (url.pathname !== "/ws") {
    socket.destroy();
    return;
  }
  const user = userFromToken(url.searchParams.get("token") ?? undefined);
  if (!user) {
    socket.write("HTTP/1.1 401 Unauthorized\r\n\r\n");
    socket.destroy();
    return;
  }
  wss.handleUpgrade(req, socket, head, (ws) => {
    const conn = hotel.connect(ws, user);
    ws.on("message", (raw) => {
      let msg: CMsg;
      try {
        msg = JSON.parse(String(raw));
      } catch {
        return;
      }
      try {
        hotel.handleMessage(conn, msg);
      } catch (err) {
        console.error("[ws] error procesando mensaje", msg?.t, err);
      }
    });
    ws.on("close", () => hotel.disconnect(conn));
    ws.on("error", () => hotel.disconnect(conn));
  });
});

// ---------- Créditos por tiempo conectado ----------
setInterval(() => {
  for (const conn of hotel.conns.values()) {
    const credits = Users.addCredits(conn.user.id, CREDITS_PER_MIN);
    conn.user.credits = credits;
    conn.send({ t: "credits", credits });
  }
}, 60_000);

server.listen(PORT, () => {
  console.log(`[PixelHotel] servidor escuchando en http://localhost:${PORT}`);
});
