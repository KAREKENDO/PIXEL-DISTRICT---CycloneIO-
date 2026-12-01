# PIXEL DISTRICT — playable base evaluation

This is an independent development candidate, not a finished release.
The original CycloneIO R63B baseline remains at `136f6e6663c298deb4bb0038ca9ed0a7488e09cf` and is not modified.

## Source and attribution
The core source is PixelHotel by romebkkk, MIT, pinned to commit
[86bd3111098aa2b7a12a118d56e4e97bbcc62fba](https://github.com/romebkkk/pixel-hotel/tree/86bd3111098aa2b7a12a118d56e4e97bbcc62fba).
See LICENSE and UPSTREAM.md. Original upstream screenshots were omitted; gameplay art is procedural.
No proprietary Habbo art or other packs were imported. This candidate currently retains upstream UI language and graphics.

## Local evaluation (not public hosting)
With Docker Desktop running:
```powershell
docker compose -p pixel-district-dev up --build -d
docker compose -p pixel-district-dev logs -f hotel
```
Open http://127.0.0.1:8060 in Chrome. Register with a disposable local test name and password.
Stop with `docker compose -p pixel-district-dev down` (keeps the database volume).

## Acceptance gates
Build/typecheck, dependency audit, pathfinding boundaries and collision tests, actual browser registration,
navigator, room creation, click-to-tile movement, catalog purchase, inventory, placement, appearance,
two independent user sessions and chat. Further gates: furniture rotation/pickup, room persistence,
reconnect, permissions, security review and sustained manual play. Passing tests does not imply a finished game.
