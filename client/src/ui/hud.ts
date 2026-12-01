export interface HudHandlers {
  openNav(): void;
  openCat(): void;
  openInv(): void;
  openLook(): void;
  openStyle(): void;
  onChat(text: string): void;
  wave(): void;
  dance(): void; // alterna bailar/parar (el estado lo lleva main)
}

export interface Hud {
  setCredits(n: number): void;
  setRoom(name: string, owner: string, isOwner: boolean): void;
  chatInput: HTMLInputElement;
}

export function initHud(h: HudHandlers): Hud {
  const label = document.createElement("div");
  label.id = "room-label";
  label.hidden = true;
  document.getElementById("ui")!.appendChild(label);

  const hud = document.createElement("div");
  hud.id = "hud";
  hud.innerHTML = `
    <div class="hud-group">
      <button id="b-nav" title="Navegador de salas">🧭</button>
      <button id="b-cat" title="Catálogo">🛍️</button>
      <button id="b-inv" title="Inventario">🎒</button>
    </div>
    <input id="chat-input" maxlength="120" placeholder="Escribe aquí y pulsa Enter para hablar…" autocomplete="off" />
    <div class="hud-group">
      <button id="b-wave" title="Saludar">👋</button>
      <button id="b-dance" title="Bailar">🕺</button>
      <button id="b-look" title="Cambiar look">👤</button>
      <button id="b-style" title="Decorar sala" hidden>🎨</button>
      <div id="credits" title="Tus créditos">💰 0</div>
    </div>`;
  document.getElementById("ui")!.appendChild(hud);

  const q = (id: string) => hud.querySelector<HTMLElement>(id)!;
  q("#b-nav").onclick = h.openNav;
  q("#b-cat").onclick = h.openCat;
  q("#b-inv").onclick = h.openInv;
  q("#b-look").onclick = h.openLook;
  q("#b-style").onclick = h.openStyle;
  q("#b-wave").onclick = h.wave;
  q("#b-dance").onclick = h.dance;

  const chatInput = hud.querySelector<HTMLInputElement>("#chat-input")!;
  chatInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      const text = chatInput.value.trim();
      if (text) h.onChat(text);
      chatInput.value = "";
      chatInput.blur();
    }
    e.stopPropagation();
  });

  return {
    setCredits(n) {
      q("#credits").textContent = `💰 ${n}`;
    },
    setRoom(name, owner, isOwner) {
      label.hidden = false;
      label.innerHTML = "";
      const b = document.createElement("b");
      b.textContent = name;
      label.appendChild(b);
      label.appendChild(document.createTextNode(` · de ${owner}`));
      q("#b-style").hidden = !isOwner;
    },
    chatInput,
  };
}
