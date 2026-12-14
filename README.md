# Lantern Tide

[![make.fun bounty](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/c/best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/TINYIUS/best-fishing-game-20261213-1200/rank.svg)](https://make.fun/c/best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/TINYIUS/best-fishing-game-20261213-1200/reward.svg)](https://make.fun/c/best-fishing-game-20261213-1200)

One lake, four spots, twelve fish — and the light changes everything.

**Lantern Tide** is an original fishing game that runs offline in a desktop
browser from static files. You fish a cross-section lake from a wooden dock:
sky, shore and lanterns above the surface; weeds, rocks and the fish
themselves below it. A day runs 06:00–22:00 through dawn, midday, dusk and
night, and the water, the sky and the fish all change with the hour.

## How it plays

- **Cast** — hold SPACE or the mouse to charge, release to throw. Farther
  casts reach deeper, bigger fish; the Old King Carp only takes a long cast
  at dawn or dusk.
- **Read the bite** — fish approach the bait and nibble first (the bobber
  dips, `…` shows). Striking then scares them off. When the bobber plunges
  and `!` flashes, press SPACE at once — strike while the closing ring is
  gold for a **perfect hook** that starts the fish winded.
- **Fight** — hold to reel, release to give line. Tension climbs while you
  wind, fastest during a surge. A shaking fish is about to surge; jumpers
  spike the line if you keep winding; divers and runners pull for deep
  water. Pin the tension in the red and the line snaps.
- **Spots and hours** — keys 1–4 move between Reed Shallows, Deep Channel,
  Lantern Pier and the Sunken Wreck, where heavy fish shelter in the hull.
  Species keep hours: dawn and dusk feed, the night belongs to the glowing
  ones. Rain wakes the lake.
- **Frenzies, streaks, trophies** — now and then the lake erupts in a
  feeding frenzy: everything bites and the big ones rise. Land fish back
  to back to build a streak the inn tips up to +50% for; trophy-class fish
  (gold halo) are worth ×1.6. Each day one spot is ★ Lucky Lantern water,
  where rare fish gather under drifting paper lanterns.
- **Bait and gear** — Q cycles bait (worm, river shrimp, glow grub, the
  golden spoon). The tackle shop (B) sells bait, longer rods and more
  forgiving lines; sell the creel there.
- **The day** — fill the catch log (L) across all twelve species, finish
  the inn's daily order for a bonus, and read the ledger at nightfall for
  what the day was worth.

Every fish, name, sound and scene is original: species are drawn
parametrically (a Mudcat's whiskers, a Lanternfish's lure, the King's little
crown), and all audio is synthesised with WebAudio — no asset files at all.

## Run it

```sh
node serve.ts          # serves game/ at http://localhost:8080
```

Or open `game/index.html` through any static file server. No build step, no
network requests. Add `?seed=anything` for a repeatable day, or
`?shot=cover|bite|log|catch` for the staged screenshot scenes.

## Layout

- `game/index.html` — the page; `game/src/` holds one job per file:
  `config` (species, spots, gear), `state` (day, purse, creel, log),
  `fishing` (cast, bite, fight), `scene` (sky, water, dock, angler),
  `fish-art` (parametric species portraits), `hud` (bars, panels, cards),
  `audio` (synth sound), `input`, `rng`, `shots` (screenshot staging).
- `main.ts` — the hand-in: copies `game/` and `screenshots/` to the output
  directory and writes `dossier.json` via `vendor/makefun-game.ts`.
- `screenshots/` — four real renders: the King Carp leaping mid-frenzy at
  dusk, the rainy dawn bite, the catch log, and a trophy Lanternfish
  landed at the Sunken Wreck at night.

MIT licensed; see `LICENSE`.
