import type { WebSocket } from "ws";
import type { CMsg, SMsg } from "../../shared/src/types";
import type { DbUser } from "./db";
import { Rooms } from "./db";
import { LiveRoom } from "./liveroom";

export class Conn {
  ws: WebSocket;
  user: DbUser;
  room: LiveRoom | null = null;
  lastChat = 0;

  constructor(ws: WebSocket, user: DbUser) {
    this.ws = ws;
    this.user = user;
  }

  send(msg: SMsg) {
    this.sendRaw(JSON.stringify(msg));
  }
  sendRaw(raw: string) {
    if (this.ws.readyState === this.ws.OPEN) this.ws.send(raw);
  }
}

export class Hotel {
  liveRooms = new Map<number, LiveRoom>();
  conns = new Map<number, Conn>(); // por userId — una sesión por usuario

  getRoom(id: number): LiveRoom | null {
    let room = this.liveRooms.get(id);
    if (room) return room;
    const meta = Rooms.meta(id);
    if (!meta) return null;
    room = new LiveRoom(meta, () => this.liveRooms.delete(id));
    this.liveRooms.set(id, room);
    return room;
  }

  occupancy(roomId: number): number {
    return this.liveRooms.get(roomId)?.avatars.size ?? 0;
  }

  connect(ws: WebSocket, user: DbUser): Conn {
    const old = this.conns.get(user.id);
    if (old) {
      old.send({ t: "err", msg: "Has iniciado sesión en otra pestaña" });
      old.ws.close();
      this.disconnect(old);
    }
    const conn = new Conn(ws, user);
    this.conns.set(user.id, conn);
    return conn;
  }

  disconnect(conn: Conn) {
    conn.room?.leave(conn);
    conn.room = null;
    if (this.conns.get(conn.user.id) === conn) this.conns.delete(conn.user.id);
  }

  handleMessage(conn: Conn, msg: CMsg) {
    switch (msg.t) {
      case "join": {
        const room = this.getRoom(Number(msg.roomId));
        if (!room) return conn.send({ t: "err", msg: "Esa sala no existe" });
        conn.room?.leave(conn);
        conn.room = room;
        room.join(conn);
        return;
      }
      case "move":
        return conn.room?.requestMove(conn, Number(msg.x), Number(msg.y));
      case "chat":
        return conn.room?.chat(conn, String(msg.text ?? ""));
      case "action":
        return conn.room?.action(conn, msg.action);
      case "look":
        return conn.room?.setLook(conn, msg.look);
      case "place":
        return conn.room?.placeFurni(conn, Number(msg.invId), Number(msg.x), Number(msg.y), Number(msg.rot));
      case "pickup":
        return conn.room?.pickupFurni(conn, Number(msg.furniId));
      case "rotate":
        return conn.room?.rotateFurni(conn, Number(msg.furniId));
      case "movefurni":
        return conn.room?.moveFurni(conn, Number(msg.furniId), Number(msg.x), Number(msg.y));
      case "style":
        return conn.room?.setStyle(conn, msg.floor, msg.wall);
    }
  }
}
