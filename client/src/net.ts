import type { CMsg, SMsg, UserPublic } from "../../shared/src/types";

type Handler = (msg: never) => void;

class NetClient {
  token: string | null = localStorage.getItem("ph_token");
  user: UserPublic | null = null;
  ws: WebSocket | null = null;
  private listeners = new Map<string, Set<(msg: SMsg) => void>>();

  async api<T>(path: string, body?: unknown): Promise<T> {
    const res = await fetch(`/api/${path}`, {
      method: body !== undefined ? "POST" : "GET",
      headers: {
        "Content-Type": "application/json",
        ...(this.token ? { Authorization: `Bearer ${this.token}` } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    const data = (await res.json().catch(() => ({}))) as T & { error?: string };
    if (!res.ok) throw new Error(data.error ?? `Error ${res.status}`);
    return data;
  }

  setSession(token: string, user: UserPublic) {
    this.token = token;
    this.user = user;
    localStorage.setItem("ph_token", token);
  }

  logout() {
    this.token = null;
    this.user = null;
    localStorage.removeItem("ph_token");
    this.ws?.close();
  }

  connect(): Promise<void> {
    return new Promise((resolve, reject) => {
      const proto = location.protocol === "https:" ? "wss:" : "ws:";
      const ws = new WebSocket(`${proto}//${location.host}/ws?token=${this.token}`);
      this.ws = ws;
      ws.onopen = () => resolve();
      ws.onerror = () => reject(new Error("No se pudo conectar al servidor"));
      ws.onmessage = (ev) => {
        let msg: SMsg;
        try {
          msg = JSON.parse(String(ev.data));
        } catch {
          return;
        }
        this.emit(msg.t, msg);
      };
      ws.onclose = () => this.emit("close", { t: "err", msg: "close" });
    });
  }

  send(msg: CMsg) {
    if (this.ws?.readyState === WebSocket.OPEN) this.ws.send(JSON.stringify(msg));
  }

  on<T extends SMsg["t"] | "close">(type: T, fn: (msg: Extract<SMsg, { t: T }> | SMsg) => void) {
    if (!this.listeners.has(type)) this.listeners.set(type, new Set());
    this.listeners.get(type)!.add(fn as (msg: SMsg) => void);
  }

  private emit(type: string, msg: SMsg) {
    this.listeners.get(type)?.forEach((fn) => fn(msg));
  }
}

export const net = new NetClient();
export type { Handler };
