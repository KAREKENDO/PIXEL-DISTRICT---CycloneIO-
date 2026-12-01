// Tipos y protocolo de mensajes compartidos cliente/servidor

export interface AvatarLook {
  skin: number; // índice en SKIN_TONES
  hairStyle: number; // 0 calvo, 1 corto, 2 largo, 3 punta
  hair: number; // índice en HAIR_COLORS
  shirt: number; // índice en CLOTH_COLORS
  pants: number; // índice en CLOTH_COLORS
}

export type AvatarAction = "stand" | "walk" | "sit" | "wave" | "dance";

export interface AvatarState {
  id: string; // id de sesión en sala
  userId: number;
  name: string;
  x: number;
  y: number;
  dir: number; // 0..7
  action: AvatarAction;
  look: AvatarLook;
}

export interface FurniState {
  id: number;
  defId: string;
  x: number;
  y: number;
  rot: number; // 0,2,4,6
  z: number; // altura de apilado en px de arte
}

export interface RoomMeta {
  id: number;
  name: string;
  ownerId: number;
  ownerName: string;
  template: string;
  floor: number;
  wall: number;
}

export interface RoomListing extends RoomMeta {
  users: number;
}

export interface UserPublic {
  id: number;
  name: string;
  credits: number;
  look: AvatarLook;
}

export interface InventoryItem {
  id: number;
  defId: string;
}

// ---- Cliente → Servidor (WebSocket) ----
export type CMsg =
  | { t: "join"; roomId: number }
  | { t: "move"; x: number; y: number }
  | { t: "chat"; text: string }
  | { t: "action"; action: "wave" | "dance" | "stop" }
  | { t: "look"; look: AvatarLook }
  | { t: "place"; invId: number; x: number; y: number; rot: number }
  | { t: "pickup"; furniId: number }
  | { t: "rotate"; furniId: number }
  | { t: "movefurni"; furniId: number; x: number; y: number }
  | { t: "style"; floor?: number; wall?: number };

// ---- Servidor → Cliente (WebSocket) ----
export interface StepMove {
  id: string;
  x: number;
  y: number;
  dir: number;
  action: AvatarAction;
}

export type SMsg =
  | {
      t: "room";
      meta: RoomMeta;
      grid: string[];
      door: { x: number; y: number };
      furni: FurniState[];
      avatars: AvatarState[];
      you: string;
    }
  | { t: "enter"; avatar: AvatarState }
  | { t: "exit"; id: string }
  | { t: "steps"; moves: StepMove[] }
  | { t: "chat"; id: string; name: string; text: string }
  | { t: "action"; id: string; action: AvatarAction; dir?: number }
  | { t: "look"; id: string; look: AvatarLook }
  | { t: "furni_add"; furni: FurniState }
  | { t: "furni_del"; id: number }
  | { t: "furni_upd"; furni: FurniState }
  | { t: "style"; floor: number; wall: number }
  | { t: "credits"; credits: number }
  | { t: "err"; msg: string };
