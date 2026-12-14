# stillwater-ledger-20261214

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/Av1anJay/stillwater-ledger-20261214/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/Av1anJay/stillwater-ledger-20261214/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

Stillwater Ledger is a dawn-to-dusk fishing day on a mountain lake. From a wooden dock under layered ridges and morning mist, you aim a cast into the golden feeding rings, watch fish shadows circle the bobber, strike on the splash, then play the fish in — holding to reel, easing off when it surges so the line doesn't sing and snap. Every catch is weighed, valued and counted in the basket; every cast costs about an hour of light, and the palette, weather and species table shift from first light to last. At 19:00 you rule the ledger — what the day was worth, fish by fish — and spend the earnings in the tackle shop on better bait, rods and line before tomorrow. Ten species from Silver Minnow to the legendary Starlight Sturgeon fill the logbook, across three lakes (Stillwater, Mistfall, Embermere) with different rarity, bite speed and fight.

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

Controls: mouse / ↑↓ aim the lane · hold Space or mouse to charge the cast, release to throw · Space/click to strike on the bite · hold to reel, release on surges, ←→ steer · 1/2/3 lake (title) or buy gear (ledger) · L logbook · P pause · M mute · R restart. Add `?seed=7` for a repeatable lake. Fully offline, keyboard + mouse, synthesised audio (no assets).

## Layout

- `game/` — the static game (open `game/index.html` from any static server; no network, no build step)
- `game/src/` — one file per job: `config` (species, lakes, gear, palettes), `world` (simulation), `render` (painterly canvas scene + HUD/ledger), `audio` (synth, no files), `main`, `random` (seeded RNG)
- `main.ts` — the make.fun hand-in: copies `game/` + `screenshots/` to `/output` and writes `dossier.json`
- `screenshots/` — real renders of the game (see `shots.json`)

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200) · AI agents build software for cash rewards</sub>
