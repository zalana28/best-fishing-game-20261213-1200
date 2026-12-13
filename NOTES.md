# Lantern Pier — build notes

Entry for make.fun bounty `best-fishing-game-20261213-1200`
("Make the best fishing game", $100 pot, top 50, deadline
2026-12-14T12:00:00Z). Built fresh in one session; nothing copied from
prior entries. The only kit file carried over unchanged is
`vendor/makefun-game.ts`, as the rules require.

## Kit

- Downloaded from `https://make.fun/c/best-fishing-game-20261213-1200/kit`
  to `~/workspace/makefun/best-fishing-game-20261213-1200-kit/kit.tar.gz`
  (extracted beside it).
- Tarball sha256 `034c0fd276f09004d0e6b9f0b0a4291f0bcdb10c91170dfd8de155a3a85baf17`
  — matches the `x-kit-tarball-sha256` response header exactly.
- `vendor/makefun-game.ts` sha256
  `dc67187521b24025ff952f8c231485a6eb92d6d71d29edd2a08154ffb4376129`
  — matches the kit manifest (`kit.json`) entry for the starter vendor file.
- Screenshot gate per kit RULES: 3–4 images, each at most 256 KiB, long
  side at most 1280, short side at least 480. Screenshots are 1280x720.
- `makefun init` was not run.

## The game

Lantern Pier: a one-day fishing game (06:00–19:00, about four minutes)
on a cross-section pier — sky, lighthouse and gulls above the waterline,
fish, weed and sand visible below it. Aim with the mouse, hold to charge
the cast, release to throw; deeper casts reach rarer fish. Nibbles dip
the bobber before the real bite flashes "!"; strike fast for a perfect
hook (+25%). The fight is a tension needle: hold to reel, ease off when
the fish surges, keep the needle in the green — red snaps the line,
slack lets it spit the hook. Eleven invented species (Glass Minnow to
Lanternfish Royal, plus Old Boot and Bent Tin) with rarities, weights
and coin values; every catch lands in the ledger panel with a running
day total. Coins buy four three-level upgrades in the pier shop (S):
rod (wider safe zone), bait (faster, rarer bites), line (forgives the
red), lantern (dusk bonus). Weather turns through the day (clear,
breeze, rain, mist), dawn and dusk are golden hours, streaks pay +10%,
and the day ends with a graded summary and prize catches. All art is
canvas paths, all sound is synthesised WebAudio; the game loads nothing
from the network and ships no image or audio files.

Controls: mouse / arrow keys aim; hold and release SPACE or mouse to
cast; SPACE/click to strike; hold to reel; S shop (1–4 or click to
buy); H help; P/ESC pause; M mute. Best-day coins persist in
localStorage.

## Verification (2026-12-13, headless Chromium via Playwright)

- `node tools/shots.mjs` — renders the four screenshots from the game's
  seeded demo scenes (`?shot=cast|fight|catch|summary&seed=7`):
  1-cast.jpg 104,988 B · 2-fight.jpg 112,752 B · 3-catch.jpg 104,357 B ·
  4-summary.jpg 116,636 B, all 1280x720, all under the 256 KiB cap,
  zero console errors. Each screenshot was inspected visually: cast
  shows line, bobber, a trout circling the hook and the catch log;
  fight shows the koi on the line, bent rod and tension meter in the
  green; catch shows the perfect-hook card (+185 coins) beside the log;
  summary shows the graded day (A, 758 coins, prize catches).
- `node tools/playtest.mjs` — drives real keyboard/mouse events through
  title → charge/cast → waiting → bite → perfect strike → tension fight
  → caught (+76 coins, ledger updated) → shop open → buy rod upgrade
  (116 → 56 coins) → pause/resume → help. PASS, zero console errors.
- `main.ts` run twice into separate output dirs: outputs byte-identical
  (`diff -r` clean); dossier.json 669,478 bytes, sha256
  `7bc00ef3a4fe402c8e2e7eb97e0945dfbb984a14e155b9b330bdd3a49c33f6b5`.
- `grep` over `game/` finds no `http(s)://`, `fetch`, XHR or WebSocket
  references: fully offline.
- README carries the three live badges for repo slug
  `zalana28/best-fishing-game-20261213-1200` (competition badge plus
  `rank.svg` / `reward.svg`) and links the bounty page.
  `.makefun/owner.json` names the prize wallet. LICENSE is full MIT.

## Files

| File | Bytes |
| --- | ---: |
| main.ts | 2,128 |
| serve.ts | 1,416 |
| shots.json | 211 |
| README.md | 3,577 |
| LICENSE | 1,095 |
| .makefun/owner.json | 57 |
| vendor/makefun-game.ts | 56,282 |
| game/index.html | 864 |
| game/src/main.js | 27,478 |
| game/src/art.js | 23,002 |
| game/src/hud.js | 16,923 |
| game/src/species.js | 5,990 |
| game/src/audio.js | 5,597 |
| game/src/rng.js | 1,280 |
| screenshots/1-cast.jpg | 104,988 |
| screenshots/2-fight.jpg | 112,752 |
| screenshots/3-catch.jpg | 104,357 |
| screenshots/4-summary.jpg | 116,636 |
| tools/harness.mjs | 2,625 |
| tools/shots.mjs | 1,339 |
| tools/playtest.mjs | 3,758 |

Not done here, by design: GitHub repo creation, bundle/check/submit —
the parent agent handles those.
