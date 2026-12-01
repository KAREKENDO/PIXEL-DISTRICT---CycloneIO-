// Burbujas de chat, toasts y menú contextual (DOM sobre el canvas)

const live: HTMLDivElement[] = [];

export function showBubble(gx: number, gy: number, name: string, text: string, mine: boolean) {
  const root = document.getElementById("bubbles")!;
  const b = document.createElement("div");
  b.className = "bubble";
  const tag = document.createElement("b");
  tag.textContent = name + ": ";
  tag.style.color = mine ? "#1d6fb8" : "#b8541d";
  b.appendChild(tag);
  b.appendChild(document.createTextNode(text));
  root.appendChild(b);

  const w = b.offsetWidth;
  const h = b.offsetHeight;
  let left = Math.max(6, Math.min(window.innerWidth - w - 6, gx - w / 2));
  let top = Math.max(6, gy - h);
  // las burbujas existentes que choquen se empujan hacia arriba
  for (const other of live) {
    const or = other.getBoundingClientRect();
    if (left < or.right && left + w > or.left && top < or.bottom && top + h > or.top) {
      const lift = or.bottom - top + 4;
      other.style.top = `${or.top - lift}px`;
    }
  }
  b.style.left = `${left}px`;
  b.style.top = `${top}px`;
  live.push(b);
  setTimeout(() => b.classList.add("fade"), 6500);
  setTimeout(() => {
    b.remove();
    const i = live.indexOf(b);
    if (i >= 0) live.splice(i, 1);
  }, 8000);
}

export function toast(msg: string) {
  const root = document.getElementById("toasts")!;
  const t = document.createElement("div");
  t.className = "toast";
  t.textContent = msg;
  root.appendChild(t);
  setTimeout(() => t.classList.add("fade"), 2600);
  setTimeout(() => t.remove(), 3300);
}

let ctxMenu: HTMLDivElement | null = null;

export function showContext(gx: number, gy: number, items: Array<{ label: string; fn: () => void }>) {
  closeContext();
  const m = document.createElement("div");
  m.className = "ctx-menu";
  for (const it of items) {
    const btn = document.createElement("button");
    btn.textContent = it.label;
    btn.onclick = () => {
      closeContext();
      it.fn();
    };
    m.appendChild(btn);
  }
  document.body.appendChild(m);
  const mw = m.offsetWidth;
  m.style.left = `${Math.min(window.innerWidth - mw - 8, gx)}px`;
  m.style.top = `${Math.min(window.innerHeight - m.offsetHeight - 8, gy)}px`;
  ctxMenu = m;
  setTimeout(() => {
    window.addEventListener("pointerdown", onOutside, { once: true });
  }, 0);
}

function onOutside(e: PointerEvent) {
  if (ctxMenu && !ctxMenu.contains(e.target as Node)) closeContext();
}

export function closeContext() {
  ctxMenu?.remove();
  ctxMenu = null;
}
