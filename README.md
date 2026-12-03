# SLINGSHOT 9 — Brake Inside · Sling Outside

[![make.fun competition](https://make.fun/badge/best-racing-game-20261202-2000.svg)](https://make.fun/bounty/best-racing-game-20261202-2000)
[![rank](https://make.fun/badge/best-racing-game-20261202-2000/muhammadaldy198/slingshot-9-racing/rank.svg)](https://make.fun/bounty/best-racing-game-20261202-2000)
[![reward](https://make.fun/badge/best-racing-game-20261202-2000/muhammadaldy198/slingshot-9-racing/reward.svg)](https://make.fun/bounty/best-racing-game-20261202-2000)

A pseudo-3D alpine racing game built for the [make.fun best racing game bounty](https://make.fun/bounty/best-racing-game-20261202-2000).

Every sharp corner carries one decision gate. **Brake inside** for the grip
line and the corner cannot throw you wide, or **sling outside** through the
orange half for a slingshot boost. Sit in the middle and you get nothing.

## Play

Open `game/index.html` in a desktop browser — no build step, no network.

- **Garage:** ←/→ pick one of 3 cars, ↑/↓ pick one of 3 circuits, Enter races
- **Drive:** WASD or arrow keys
- **Space:** drift · **Shift:** boost · **P:** pause · **R:** restart · **G:** garage · **M:** mute
- Touch buttons appear on coarse-pointer devices

Three laps against a seven-rival field that rubber-bands to stay close,
with lap timing, a live minimap, gate scoring and a podium finish.

## Layout

- `game/js/track-data.js` — circuits, cars and segment building
- `game/js/race-simulation.js` — physics, rival AI and the gate decision
- `game/js/road-renderer.js` — pseudo-3D projection and the foreground car
- `game/js/car-art.js` — vector car silhouettes, rear and side views
- `game/js/scenery.js` — peaks, pines, decision signs, gate arches, gantry
- `game/js/hud.js` — race plates, minimap, garage and results
- `game/js/audio.js` — synthesized engine and gate chimes
- `main.ts` — hand-in program: copies `game/` and `screenshots/` out and
  writes `dossier.json` with the kit library in `vendor/makefun-game.ts`

MIT licensed.
