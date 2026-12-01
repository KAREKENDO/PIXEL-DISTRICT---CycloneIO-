# PixelHotel — Réplica tipo Habbo
**Plan maestro del proyecto** · v1.0 · 2026-06-12

> Juego social multijugador de habitaciones isométricas, inspirado en Habbo Hotel.
> Nombre y assets 100% originales (Habbo es marca registrada de Sulake — cero assets suyos).

---

## 1. Visión y alcance

**Qué es:** hotel virtual en el navegador. Te registras, entras a salas isométricas, caminas con click, chateas con burbujas, decoras tus salas con muebles comprados en catálogo con créditos, y visitas salas de otros usuarios en tiempo real.

**MVP (lo que se construye ahora):**
- Motor isométrico 2:1 con profundidad correcta y pathfinding A*
- Avatar 8 direcciones: caminar, sentarse, saludar, bailar
- Chat en tiempo real con burbujas apiladas
- Multijugador server-authoritative (varias personas en la misma sala)
- Catálogo, inventario, créditos, colocar/rotar/recoger muebles
- Editor de sala (cambiar suelo/pared, guardar layout)
- Navegador de salas (públicas + propias), crear sala
- Cuentas (registro/login con hash bcrypt), persistencia total en SQLite

**Fuera del MVP (fase 2 futura):** tradeo entre usuarios, lista de amigos/MSN interno, grupos, mascotas, wired/furni programables, moderación avanzada, app móvil.

---

## 2. Stack técnico (decisiones)

| Capa | Elección | Por qué |
|---|---|---|
| Cliente | **TypeScript + Vite + PixiJS v8** | WebGL 2D, ideal para isométrico, sprites y miles de objetos |
| Servidor | **Node.js + TypeScript + Colyseus** | Framework de salas multijugador con sync de estado — encaja 1:1 con el modelo de Habbo |
| Base de datos | **SQLite (better-sqlite3)** | Cero infraestructura, perfecto para single-server; migrable a Postgres después |
| Protocolo | WebSocket (Colyseus schema binario) | Delta-sync automático del estado de sala |
| Auth | JWT simple + bcrypt | Suficiente para MVP |
| Assets | **Pixel art original generado proceduralmente** (script Node que dibuja spritesheets a canvas) | Evita IP de Sulake; paleta consistente; mejorable después con arte real |
| Monorepo | npm workspaces: `client/`, `server/`, `shared/`, `tools/` | Tipos compartidos cliente-servidor |

**Avatar:** sistema paper-doll por capas (cuerpo, pelo, camiseta, pantalón) con tintado por color → miles de combinaciones con pocos sprites.

---

## 3. Arquitectura

```
┌──────────────── CLIENTE (Vite + PixiJS) ────────────────┐
│ Scenes: Login → Navegador → Sala                        │
│ IsoEngine: grid 64×32, screen↔tile, depth-sort, cámara  │
│ Entities: Avatar (paper-doll), Furni, TileCursor        │
│ UI (DOM overlay): chat, catálogo, inventario, navegador │
└───────────────────────┬─────────────────────────────────┘
                        │ WebSocket (Colyseus)
┌───────────────────────┴─────────────────────────────────┐
│ SERVIDOR (Node + Colyseus)                              │
│ RoomState schema: avatares, furni, chat                 │
│ Validación: movimiento (A* servidor), permisos, créditos│
│ REST: /auth/register /auth/login /catalog               │
│ SQLite: users, rooms, furni_defs, room_items, inventory │
└─────────────────────────────────────────────────────────┘
```

**Reglas clave:**
- El servidor es la única autoridad: el cliente pide "caminar a (x,y)" y el servidor calcula la ruta y la emite. El cliente solo interpola.
- `shared/` define tipos de mensajes y catálogo de furni — un solo origen de verdad.
- Depth-sorting: `z = (tileX + tileY) * 1000 + capa` (suelo < sombras < furni < avatar).

---

## 4. Fases de ejecución

### Fase 0 — Scaffolding *(criterio: `npm run dev` levanta cliente+servidor)*
Monorepo, TS config, Vite, Colyseus hello-world, ESLint, scripts.

### Fase 1 — Motor isométrico + avatar local *(criterio: caminas por una sala renderizada)*
Generador de spritesheets (tiles, paredes, avatar 8-dir), render de sala desde heightmap, click-to-tile, A*, animación de caminar interpolada, sentarse en dirección.

### Fase 2 — Multijugador + chat *(criterio: 2 pestañas se ven y chatean)*
RoomState Colyseus, join/leave, broadcast de movimiento, burbujas de chat apiladas con timeout, nombre sobre cabeza, lista de usuarios en sala.

### Fase 3 — Furni: catálogo, inventario, editor *(criterio: compras, colocas, rotas, recoges; furni bloquea el paso; te sientas en sillas)*
~25 muebles base (sillas, mesas, sofás, plantas, lámparas, alfombras, raros), colisión en pathfinding, apilado simple, modo editor del dueño, cambiar suelo/pared.

### Fase 4 — Cuentas + persistencia + navegador *(criterio: cierras todo, vuelves, y tu sala/inventario/créditos siguen)*
Registro/login, JWT, SQLite con migraciones, navegador de salas con ocupación en vivo, crear sala desde plantillas, créditos ganados por tiempo conectado.

### Fase 5 — Pulido y verificación final *(criterio: demo completa grabada con screenshots, sin errores en consola)*
Bailar/saludar/emotes, doble-click para sentarse, sonidos UI opcionales, pantalla de carga, responsive, pase de QA con preview tools, README con instrucciones.

---

## 5. Estructura de archivos

```
pixel-hotel/
├── PLAN.md
├── package.json              # workspaces
├── shared/src/               # tipos, mensajes, furni-catalog.ts, constantes
├── tools/generate-assets.ts  # genera spritesheets PNG proceduralmente
├── client/
│   ├── index.html
│   └── src/
│       ├── engine/           # iso.ts, camera.ts, depth.ts, input.ts
│       ├── entities/         # avatar.ts, furni.ts, tilecursor.ts
│       ├── scenes/           # login.ts, navigator.ts, room.ts
│       ├── net/              # colyseus client, auth api
│       └── ui/               # chat.ts, catalog.ts, inventory.ts (DOM)
└── server/src/
    ├── index.ts              # express + colyseus
    ├── rooms/HotelRoom.ts    # lógica de sala
    ├── state/                # schemas colyseus
    ├── auth/                 # register/login/jwt
    ├── db/                   # sqlite + migraciones
    └── logic/pathfind.ts     # A* compartido conceptualmente con cliente
```

---

## 6. Riesgos y mitigación

| Riesgo | Mitigación |
|---|---|
| IP de Sulake (assets/nombre) | Nombre propio "PixelHotel", arte 100% generado, sin sprites de Habbo |
| Calidad visual del pixel art procedural | Paleta cuidada + estilo consistente; los assets son archivos PNG reemplazables sin tocar código |
| Alcance infinito (Habbo tiene 20 años de features) | MVP cerrado arriba; nada fuera de las 5 fases sin nuevo OK |
| Sync multijugador con lag | Servidor autoritativo + interpolación cliente; sin predicción compleja en MVP |

---

## 7. Verificación

Cada fase termina con: servidor+cliente corriendo, prueba en preview con 2 sesiones simultáneas cuando aplique, consola sin errores, screenshot de evidencia. Al final: demo end-to-end (registro → crear sala → decorar → segundo usuario entra → chat).
