import { net } from "../net";
import type { UserPublic } from "../../../shared/src/types";

/** Pantalla de login/registro. Resuelve cuando hay sesión válida. */
export function showLogin(): Promise<UserPublic> {
  return new Promise((resolve) => {
    const el = document.createElement("div");
    el.id = "login";
    el.innerHTML = `
      <div class="login-card">
        <div class="login-logo">Pixel<span>Hotel</span></div>
        <div class="login-sub">Tu hotel virtual pixelado</div>
        <div class="login-tabs">
          <button class="tab active" data-tab="login">Entrar</button>
          <button class="tab" data-tab="register">Crear cuenta</button>
        </div>
        <form>
          <input name="name" placeholder="Nombre de usuario" maxlength="16" autocomplete="username" required />
          <input name="pass" type="password" placeholder="Contraseña" autocomplete="current-password" required />
          <div class="login-error" hidden></div>
          <button type="submit" class="btn-primary">Entrar al hotel</button>
        </form>
      </div>`;
    document.body.appendChild(el);

    let mode: "login" | "register" = "login";
    const tabs = el.querySelectorAll<HTMLButtonElement>(".tab");
    const submitBtn = el.querySelector<HTMLButtonElement>(".btn-primary")!;
    const errBox = el.querySelector<HTMLDivElement>(".login-error")!;
    tabs.forEach((t) =>
      t.addEventListener("click", () => {
        mode = t.dataset.tab as typeof mode;
        tabs.forEach((x) => x.classList.toggle("active", x === t));
        submitBtn.textContent = mode === "login" ? "Entrar al hotel" : "Registrarse y entrar";
        errBox.hidden = true;
      }),
    );

    el.querySelector("form")!.addEventListener("submit", async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target as HTMLFormElement);
      const name = String(fd.get("name") ?? "").trim();
      const pass = String(fd.get("pass") ?? "");
      submitBtn.disabled = true;
      try {
        const data = await net.api<{ token: string; user: UserPublic }>(mode, { name, pass });
        net.setSession(data.token, data.user);
        el.remove();
        resolve(data.user);
      } catch (err) {
        errBox.textContent = (err as Error).message;
        errBox.hidden = false;
      } finally {
        submitBtn.disabled = false;
      }
    });
  });
}
