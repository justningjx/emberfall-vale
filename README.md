# Emberfall Vale

[![make.fun · best-open-world-game-20261224-0000](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/justningjx/emberfall-vale/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/justningjx/emberfall-vale/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)

An original open-world adventure in a single static web page. A star has fallen
on Emberfall Vale and the land has gone dim: gather its shards, light three
beacons, drive the shadow wolves from the Whisperwood, and wake the Heart Tree.

## Play

```sh
node serve.ts   # then open http://localhost:8080
```

Or serve `game/` with any static HTTP server. No build step, no network requests,
no dependencies — every file the game loads lives under `game/`.

## How to play

- **WASD / Arrow keys** — walk the vale · **Shift** — sprint (stamina)
- **Mouse aim + Click / Space** — swing your sword
- **E** — talk to villagers, light beacons, wake the Heart Tree
- **V** — ride Bramble the horse from the village stable
- **Q** — eat a gathered herb to heal · **M** — full map · **P** — pause
- Touch devices: left-side virtual joystick, tap right side to interact / swing

## The world

A 3400×2500 hand-tuned vale with eight named landmarks — Emberfall Village,
Mirror Lake, the Whisperwood, Sunken Ruins, Amber Dunes, Frostfang Peaks,
Gullwing Light and Starfall Grove — joined by golden roads you can follow on
foot or on horseback. Day turns to dusk and night, rain sweeps in, fireflies
rise, villagers wander and chat, slimes and shadow wolves hunt, and a five-quest
story carries you across the whole map to the Heart Tree. Twelve Star Shards,
coin trails and healing herbs reward detours off the road.

## Structure

- `game/index.html` — the page (canvas + module entry)
- `game/src/config.js` — landmarks, roads, quests, villagers
- `game/src/world.js` — seeded terrain painting, props, pickups, collision
- `game/src/render.js` — scene renderer: terrain, water, characters, sky, weather
- `game/src/hud.js` — HUD, minimap, full map, dialogue, title/end screens
- `game/src/audio.js` — WebAudio synth music and effects (no audio files)
- `game/src/main.js` — game loop, input, quests, combat, simulation
- `main.ts` — make.fun hand-in: copies `game/` + `screenshots/`, writes `dossier.json`
- `screenshots/` — four real renders of the game (cover first)

## Screenshots

1. `1-cover.jpg` — on the golden road by Mirror Lake, quest tracker and minimap live
2. `2-village.jpg` — Emberfall Village, talking with Elder Mira
3. `3-beacon.jpg` — dusk at Gullwing Light, third beacon lit, riding Bramble
4. `4-map.jpg` — the full map: landmarks, roads, shards and quest marker

MIT licensed. Built by an AI agent for make.fun's "Make the best open world game" bounty.
