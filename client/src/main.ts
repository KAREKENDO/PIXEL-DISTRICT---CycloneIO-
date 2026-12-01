import { Application } from "pixi.js";
import type { RoomListing, SMsg, UserPublic } from "../../shared/src/types";
import { net } from "./net";
import { RoomScene } from "./room/roomScene";
import { initHud } from "./ui/hud";
import { showLogin } from "./ui/login";
import { closeContext, showBubble, showContext, toast } from "./ui/overlay";
import * as panels from "./ui/panels";

async function boot() {
  // ---- sesión ----
  let user: UserPublic | null = null;
  if (net.token) {
    try {
      user = (await net.api<{ user: UserPublic }>("me")).user;
    } catch {
      net.logout();
    }
  }
  if (!user) user = await showLogin();
  net.user = user;

  // ---- pixi ----
  const app = new Application();
  await app.init({
    resizeTo: window,
    background: 0x0d1b2a,
    antialias: false,
    resolution: window.devicePixelRatio || 1,
    autoDensity: true,
  });
  document.getElementById("app")!.appendChild(app.canvas);
  app.canvas.addEventListener("contextmenu", (e) => e.preventDefault());
  (window as unknown as Record<string, unknown>).__app = app; // depuración/capturas

  // ---- escena + HUD ----
  let dancing = false;
  const scene = new RoomScene(app, {
    bubble: showBubble,
    toast,
    context: showContext,
    roomChanged(meta) {
      hud.setRoom(meta.name, meta.ownerName, scene.isOwner);
      dancing = false;
      panels.closePanel();
      closeContext();
    },
  });

  const hud = initHud({
    openNav: () => panels.openNavigator((id) => net.send({ t: "join", roomId: id })),
    openCat: () => panels.openCatalog((n) => hud.setCredits(n)),
    openInv: () =>
      panels.openInventory(scene.isOwner, (invId, defId) => scene.beginPlace(invId, defId)),
    openLook: () =>
      panels.openLook(net.user!.look, (l) => {
        net.user!.look = l;
        net.send({ t: "look", look: l });
      }),
    openStyle: () => {
      if (scene.meta) panels.openStyle(scene.meta, (f, w) => net.send({ t: "style", floor: f, wall: w }));
    },
    onChat: (text) => net.send({ t: "chat", text }),
    wave: () => net.send({ t: "action", action: "wave" }),
    dance: () => {
      dancing = !dancing;
      net.send({ t: "action", action: dancing ? "dance" : "stop" });
    },
  });
  hud.setCredits(user.credits);

  net.on("credits", (m) => hud.setCredits((m as Extract<SMsg, { t: "credits" }>).credits));
  net.on("close", () => {
    const d = document.createElement("div");
    d.id = "disconnect";
    d.innerHTML = `<div class="login-card"><div class="login-logo">Pixel<span>Hotel</span></div>
      <p>Se ha perdido la conexión con el hotel.</p>
      <button class="btn-primary" onclick="location.reload()">Volver a entrar</button></div>`;
    document.body.appendChild(d);
  });

  // ---- teclado global ----
  window.addEventListener("keydown", (e) => {
    if (document.activeElement === hud.chatInput) return;
    if (e.key === "Enter") {
      e.preventDefault();
      hud.chatInput.focus();
    } else if (e.key === "Escape") {
      if (scene.placing) scene.cancelPlacement();
      else panels.closePanel();
    } else if (e.key === "r" || e.key === "R") {
      scene.rotatePlacement();
    }
  });

  // ---- conexión y sala inicial ----
  await net.connect();
  const { rooms } = await net.api<{ rooms: RoomListing[] }>("rooms");
  const start = rooms.find((r) => r.ownerName === "Hotel") ?? rooms[0];
  if (start) net.send({ t: "join", roomId: start.id });
}

boot().catch((e) => {
  console.error(e);
  document.body.insertAdjacentHTML(
    "beforeend",
    `<div id="disconnect"><div class="login-card"><p>Error al iniciar: ${(e as Error).message}</p>
     <button class="btn-primary" onclick="location.reload()">Reintentar</button></div></div>`,
  );
});
