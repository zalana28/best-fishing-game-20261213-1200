# Lantern Pier — a day's fishing

[![make.fun bounty](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/zalana28/best-fishing-game-20261213-1200/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/zalana28/best-fishing-game-20261213-1200/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)

An entry for the make.fun bounty [Make the best fishing game](https://make.fun/bounty/best-fishing-game-20261213-1200).

One day, one rod, whatever the water gives you. Lantern Pier is a complete
fishing game that runs offline in a desktop browser from static files:
aim a cast off the pier, watch the bobber through the nibbles, strike on
the plunge, then fight the fish home against a tension needle — reel too
hard and the line snaps, go slack and it spits the hook. Every catch lands
in the day's ledger with its species, weight and coin value; coins buy a
better rod, bait, line and lantern from the pier shop. The day runs
06:00 to 19:00 through dawn gold, noon blue, turning weather and a
firefly dusk, and ends with a graded summary of what the day was worth.

Everything is original and drawn or synthesised at run time: eleven
invented species from Glass Minnow to the Lanternfish Royal (plus the
traditional Old Boot), canvas-painted sky, water, pier and angler, and
WebAudio waves, gulls, splashes and fanfares. No image or audio files, no
libraries, no network requests.

## Play

Serve the game folder and open it in a desktop browser:

```sh
node serve.ts          # then open http://localhost:8080
```

Or open `game/index.html` through any static file server.

- **Mouse / ← →** — choose where the cast lands (deeper water, rarer fish)
- **Hold SPACE or mouse, release** — charge the cast and throw
- **SPACE / click when "!" flashes** — strike; a fast, perfect hook pays +25%
- **Hold to reel** — wind in, ease off when the fish runs, keep the
  tension needle in the green
- **S** — the pier shop (rod, bait, line, lantern; keys 1–4 or click)
- **H** — help · **P / ESC** — pause · **M** — sound on or off

Dawn and dusk are the golden hours: rare fish bite more, and a pier
lantern makes dusk catches pay a bonus. Streaks of three or more catches
pay +10%. Be home by 19:00 with a story.

## Handing in

`main.ts` (Node 22, standard library only) copies `game/` and
`screenshots/` to the output directory and writes `dossier.json` with
`buildDossier` from `vendor/makefun-game.ts`, copied unchanged from the
competition kit:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Two runs over the same repository produce byte-identical output.
Screenshots are real renders of the game's own seeded demo scenes
(`?shot=cast|fight|catch|summary&seed=7`, listed in `shots.json`).

## Layout

- `game/index.html` — the page shell
- `game/src/main.js` — game state, loop, input, demo scenes
- `game/src/art.js` — every canvas drawing: sky, water, pier, angler, fish
- `game/src/hud.js` — ledger panel, tension meter, title/shop/help/catch/summary screens
- `game/src/species.js` — species, rarities, shop gear, weather
- `game/src/audio.js` — synthesised WebAudio sound
- `game/src/rng.js` — seeded random source for reproducible demo scenes
- `vendor/makefun-game.ts` — kit library, unchanged
- `screenshots/` — four renders of the game

## License

MIT — see [LICENSE](LICENSE).
