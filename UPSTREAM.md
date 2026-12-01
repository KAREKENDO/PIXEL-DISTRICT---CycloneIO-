# 🏨 PixelHotel

Hotel virtual multijugador en el navegador, inspirado en Habbo Hotel. Salas isométricas,
avatares personalizables, chat con burbujas, catálogo de muebles, créditos y persistencia total.
**Nombre y arte 100 % originales** (pixel art generado proceduralmente en tiempo de ejecución).

![PixelHotel](screenshots/pixelhotel-plaza.png)

## Arrancar

Requisitos: **Node.js 22.5+** (usa el SQLite integrado de Node, sin dependencias nativas).

```bash
npm install
npm run dev
```

- Cliente: http://localhost:5180
- Servidor (API + WebSocket): http://localhost:3060
- Base de datos: `server/data/hotel.db` (se crea sola con 3 salas públicas)

## Cómo se juega

| Acción | Cómo |
|---|---|
| Moverte | Clic en una casilla (A* en el servidor) |
| Sentarte | Camina hasta una silla/sofá/taburete |
| Hablar | `Enter` → escribe → `Enter` (burbujas estilo Habbo) |
| Saludar / Bailar | Botones 👋 / 🕺 del HUD |
| Cambiar look | Botón 👤 (piel, peinado, colores) |
| Comprar muebles | Botón 🛍️ — los créditos suben +2/min conectado |
| Colocar muebles | Botón 🎒 → clic en el mueble → clic en casilla. `R` gira, `Esc` cancela |
| Girar / Mover / Recoger | Clic derecho sobre el mueble (solo en tus salas) |
| Decorar suelo/paredes | Botón 🎨 (solo dueño) |
| Crear sala | Botón 🧭 → "Crear sala nueva" (4 plantillas, máx. 5 salas) |
| Mover la cámara | Arrastra el fondo |

## Arquitectura

- **Cliente**: TypeScript + Vite + PixiJS v8. Todo el arte (suelos, paredes, 24 muebles y el
  avatar paper-doll con 5 orientaciones × 12 poses) se rasteriza a mano píxel a píxel en
  canvas al arrancar — sin assets binarios, sin antialiasing.
- **Servidor**: Node + Express + ws. Autoritativo: calcula rutas, valida colocaciones,
  créditos y permisos. Tick de sala a 120 ms, paso de casilla a 460 ms.
- **Persistencia**: `node:sqlite` (usuarios con scrypt, sesiones, salas, muebles, inventario).
- **Compartido**: tipos del protocolo, catálogo, plantillas y A* en `shared/` — una sola
  fuente de verdad para cliente y servidor.

```
shared/src/   tipos, protocolo, catálogo de furni, plantillas, pathfinding
server/src/   index (REST+WS) · hotel (conexiones) · liveroom (lógica de sala) · db · auth
client/src/   engine/ (iso) · assets/ (pixel art procedural) · room/ (escena, avatar) · ui/
```

Plan completo del proyecto en [PLAN.md](PLAN.md).
