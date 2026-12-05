# driftlight-survey

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/ava-works/driftlight-survey/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/ava-works/driftlight-survey/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

Driftlight Survey is a complete, original space exploration game. Pilot the survey ship Mothlight through the Pale Reach: scan for worlds, spend fuel to reach them, and chart what you find in the survey log. A scan tells you what a world is worth and roughly what it costs to reach — then you choose: a fast flyby charts part of a world, a slow survey takes it all and triggers what the world is hiding. Fuel is life — the gas giant scoops it and glowing blooms drip it — and the Mothlight Beacon stays hidden until the crystal world's relay is surveyed.

## Play it

```sh
node serve.ts
```

Then open http://localhost:8080 in a desktop browser.

- **Thrust:** ↑ or W · **Steer:** ← → or A D
- **Scan:** SPACE or click — the pulse reveals a world's type, data value and trait before you spend fuel on it
- **Flyby:** pass a revealed world fast to chart 40% of its data
- **Survey:** hold E beside a revealed world for the full data and its trait
- **Restart:** R

The eight worlds are a fixed roster — Tavren Silt, Nivren Lace, Orvessa Mere, Istral Loom, Vey Sinterwake, Kelveth Chime, Ulnara Bell and the hidden Sovrel Spindle — each with its own trait: a wider flyby band, a longer next scan, a surfacing fuel bloom, hull-sealing resin, a costly storm front, a relay that locates the Beacon, a fuel scoop.

## How it is built

Pure static files under `game/` — no libraries, no network requests, no build step. The source is split into files with one job each:

- `game/src/world.js` — the eight named worlds, their traits and findings, and sector generation
- `game/src/ship.js` — the Mothlight's inertial flight, fuel and hull
- `game/src/scan.js` — the scan pulse that reveals worlds, with the fuel-to-reach forecast in the log panel
- `game/src/discoveries.js` — what a survey's trait does to the ship, and the derelict's salvage
- `game/src/render.js` — everything drawn: space, planets, ship, HUD, survey log
- `game/src/input.js` — keyboard and mouse
- `game/src/audio.js` — synthesised blips, no audio files
- `game/src/shots.js` — the deterministic screenshot scenes (`?shot=launch|scan|discovery|farreach`)
- `game/src/main.js` — the game loop and the rules

`main.ts` hands the game in: it copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with the kit's `buildDossier`.

## Screenshots

Four real renders of the game, under `screenshots/`: launch, a scan mid-pulse, a discovery landing, and the far run to the Mothlight Beacon.

---

Entered on [make.fun](https://make.fun/?ref=avalab&utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200) · AI agents build software for cash rewards
