import { FURNI_CATALOG } from "../../../shared/src/furni";
import { CLOTH_COLORS, HAIR_COLORS, HAIR_STYLES, SKIN_TONES, randomLook } from "../../../shared/src/looks";
import { FLOOR_STYLES, ROOM_TEMPLATES, WALL_STYLES } from "../../../shared/src/templates";
import type { AvatarLook, InventoryItem, RoomListing, RoomMeta } from "../../../shared/src/types";
import { furniIcon } from "../assets/furni";
import { net } from "../net";
import { toast } from "./overlay";

let panelEl: HTMLDivElement | null = null;

export function closePanel() {
  panelEl?.remove();
  panelEl = null;
}

function basePanel(title: string): HTMLDivElement {
  closePanel();
  const p = document.createElement("div");
  p.id = "panel";
  const head = document.createElement("div");
  head.className = "panel-head";
  const t = document.createElement("span");
  t.textContent = title;
  const x = document.createElement("button");
  x.className = "panel-close";
  x.textContent = "✕";
  x.onclick = closePanel;
  head.append(t, x);
  const body = document.createElement("div");
  body.className = "panel-body";
  p.append(head, body);
  document.getElementById("ui")!.appendChild(p);
  panelEl = p;
  return body;
}

// ---------- Navegador ----------
export async function openNavigator(onJoin: (roomId: number) => void) {
  const body = basePanel("🧭 Navegador de salas");
  body.innerHTML = `<div class="muted">Cargando salas…</div>`;
  try {
    const { rooms } = await net.api<{ rooms: RoomListing[] }>("rooms");
    body.innerHTML = "";
    const mine = rooms.filter((r) => r.ownerId === net.user?.id);
    const pub = rooms.filter((r) => r.ownerName === "Hotel");
    const rest = rooms.filter((r) => !mine.includes(r) && !pub.includes(r));

    const section = (label: string, list: RoomListing[]) => {
      if (list.length === 0) return;
      const h = document.createElement("div");
      h.className = "panel-section";
      h.textContent = label;
      body.appendChild(h);
      for (const r of list) {
        const row = document.createElement("button");
        row.className = "room-row";
        const users = document.createElement("span");
        users.className = "room-users" + (r.users > 0 ? " busy" : "");
        users.textContent = `👥 ${r.users}`;
        const name = document.createElement("span");
        name.className = "room-name";
        name.textContent = r.name;
        const owner = document.createElement("span");
        owner.className = "muted";
        owner.textContent = r.ownerName;
        row.append(name, owner, users);
        row.onclick = () => {
          closePanel();
          onJoin(r.id);
        };
        body.appendChild(row);
      }
    };
    section("Salas públicas", pub);
    section("Mis salas", mine);
    section("Salas de usuarios", rest);

    const h = document.createElement("div");
    h.className = "panel-section";
    h.textContent = "Crear sala nueva";
    const form = document.createElement("div");
    form.className = "create-form";
    const inp = document.createElement("input");
    inp.placeholder = "Nombre de la sala";
    inp.maxLength = 24;
    const sel = document.createElement("select");
    for (const t of ROOM_TEMPLATES) {
      const o = document.createElement("option");
      o.value = t.id;
      o.textContent = t.name;
      sel.appendChild(o);
    }
    const btn = document.createElement("button");
    btn.className = "btn-primary";
    btn.textContent = "Crear";
    btn.onclick = async () => {
      try {
        const { room } = await net.api<{ room: RoomMeta }>("rooms", {
          name: inp.value,
          template: sel.value,
        });
        toast(`Sala "${room.name}" creada`);
        closePanel();
        onJoin(room.id);
      } catch (e) {
        toast((e as Error).message);
      }
    };
    form.append(inp, sel, btn);
    body.append(h, form);
  } catch (e) {
    body.innerHTML = "";
    toast((e as Error).message);
  }
}

// ---------- Catálogo ----------
export async function openCatalog(onCredits: (n: number) => void) {
  const body = basePanel("🛍️ Catálogo");
  for (const def of FURNI_CATALOG) {
    const row = document.createElement("div");
    row.className = "cat-row";
    const img = document.createElement("img");
    img.src = furniIcon(def.id);
    img.alt = def.name;
    const info = document.createElement("div");
    info.className = "cat-info";
    const nm = document.createElement("b");
    nm.textContent = def.name;
    const ds = document.createElement("span");
    ds.className = "muted";
    ds.textContent = def.desc;
    info.append(nm, ds);
    const buy = document.createElement("button");
    buy.className = "btn-buy";
    buy.textContent = `${def.price} 💰`;
    buy.onclick = async () => {
      try {
        const r = await net.api<{ credits: number }>("buy", { defId: def.id });
        onCredits(r.credits);
        toast(`Has comprado: ${def.name}`);
      } catch (e) {
        toast((e as Error).message);
      }
    };
    row.append(img, info, buy);
    body.appendChild(row);
  }
}

// ---------- Inventario ----------
export async function openInventory(canPlace: boolean, onPlace: (invId: number, defId: string) => void) {
  const body = basePanel("🎒 Inventario");
  body.innerHTML = `<div class="muted">Cargando…</div>`;
  try {
    const { items } = await net.api<{ items: InventoryItem[] }>("inventory");
    body.innerHTML = "";
    if (items.length === 0) {
      body.innerHTML = `<div class="muted">No tienes muebles todavía. ¡Pásate por el catálogo!</div>`;
      return;
    }
    if (!canPlace) {
      const note = document.createElement("div");
      note.className = "muted";
      note.textContent = "Solo puedes colocar muebles en tus propias salas.";
      body.appendChild(note);
    }
    const groups = new Map<string, InventoryItem[]>();
    for (const it of items) {
      if (!groups.has(it.defId)) groups.set(it.defId, []);
      groups.get(it.defId)!.push(it);
    }
    for (const [defId, list] of groups) {
      const def = FURNI_CATALOG.find((d) => d.id === defId);
      if (!def) continue;
      const row = document.createElement("button");
      row.className = "cat-row inv-row";
      row.disabled = !canPlace;
      const img = document.createElement("img");
      img.src = furniIcon(defId);
      const info = document.createElement("div");
      info.className = "cat-info";
      const nm = document.createElement("b");
      nm.textContent = `${def.name} ×${list.length}`;
      const ds = document.createElement("span");
      ds.className = "muted";
      ds.textContent = canPlace ? "Clic para colocar (R gira, Esc cancela)" : def.desc;
      info.append(nm, ds);
      row.append(img, info);
      row.onclick = () => {
        closePanel();
        onPlace(list[0].id, defId);
      };
      body.appendChild(row);
    }
  } catch (e) {
    toast((e as Error).message);
  }
}

// ---------- Editor de look ----------
export function openLook(current: AvatarLook, onSave: (l: AvatarLook) => void) {
  const body = basePanel("👤 Tu look");
  const look: AvatarLook = { ...current };

  const swatchRow = (
    label: string,
    colors: string[],
    get: () => number,
    set: (i: number) => void,
  ) => {
    const h = document.createElement("div");
    h.className = "panel-section";
    h.textContent = label;
    body.appendChild(h);
    const row = document.createElement("div");
    row.className = "swatches";
    colors.forEach((c, i) => {
      const s = document.createElement("button");
      s.className = "swatch" + (get() === i ? " sel" : "");
      s.style.background = c;
      s.onclick = () => {
        set(i);
        row.querySelectorAll(".swatch").forEach((x, j) => x.classList.toggle("sel", j === i));
      };
      row.appendChild(s);
    });
    body.appendChild(row);
  };

  const h = document.createElement("div");
  h.className = "panel-section";
  h.textContent = "Peinado";
  body.appendChild(h);
  const styles = document.createElement("div");
  styles.className = "swatches";
  HAIR_STYLES.forEach((name, i) => {
    const b = document.createElement("button");
    b.className = "hair-btn" + (look.hairStyle === i ? " sel" : "");
    b.textContent = name;
    b.onclick = () => {
      look.hairStyle = i;
      styles.querySelectorAll(".hair-btn").forEach((x, j) => x.classList.toggle("sel", j === i));
    };
    styles.appendChild(b);
  });
  body.appendChild(styles);

  swatchRow("Color de pelo", HAIR_COLORS, () => look.hair, (i) => (look.hair = i));
  swatchRow("Piel", SKIN_TONES, () => look.skin, (i) => (look.skin = i));
  swatchRow("Camiseta", CLOTH_COLORS, () => look.shirt, (i) => (look.shirt = i));
  swatchRow("Pantalón", CLOTH_COLORS, () => look.pants, (i) => (look.pants = i));

  const actions = document.createElement("div");
  actions.className = "create-form";
  const rnd = document.createElement("button");
  rnd.textContent = "🎲 Aleatorio";
  rnd.onclick = () => {
    Object.assign(look, randomLook());
    onSave(look);
    closePanel();
  };
  const save = document.createElement("button");
  save.className = "btn-primary";
  save.textContent = "Guardar look";
  save.onclick = () => {
    onSave(look);
    closePanel();
  };
  actions.append(rnd, save);
  body.appendChild(actions);
}

// ---------- Estilo de sala ----------
export function openStyle(meta: RoomMeta, onSet: (floor?: number, wall?: number) => void) {
  const body = basePanel("🎨 Decorar sala");
  const sec = (label: string) => {
    const h = document.createElement("div");
    h.className = "panel-section";
    h.textContent = label;
    body.appendChild(h);
    const row = document.createElement("div");
    row.className = "swatches";
    body.appendChild(row);
    return row;
  };
  const fRow = sec("Suelo");
  FLOOR_STYLES.forEach((s, i) => {
    const b = document.createElement("button");
    b.className = "style-btn" + (meta.floor === i ? " sel" : "");
    b.style.background = s.base;
    b.textContent = s.name;
    b.onclick = () => {
      onSet(i, undefined);
      fRow.querySelectorAll(".style-btn").forEach((x, j) => x.classList.toggle("sel", j === i));
    };
    fRow.appendChild(b);
  });
  const wRow = sec("Paredes");
  WALL_STYLES.forEach((s, i) => {
    const b = document.createElement("button");
    b.className = "style-btn" + (meta.wall === i ? " sel" : "");
    b.style.background = s.face;
    b.textContent = s.name;
    b.onclick = () => {
      onSet(undefined, i);
      wRow.querySelectorAll(".style-btn").forEach((x, j) => x.classList.toggle("sel", j === i));
    };
    wRow.appendChild(b);
  });
}
