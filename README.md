[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/yuji619/makefun-roguelike-deckbuilder/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/yuji619/makefun-roguelike-deckbuilder/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

# Ember Atlas

A roguelike deckbuilder about the last cartographer of a tower that redraws
itself nightly. You climb twelve floors of branching rooms with a deck of
ember and ink, drafting cards, collecting relics and potions, and out-reading
every enemy intent — until the final page, where **The Unwritten** waits.

![Battle: hand, energy, enemy intents and the tower map](screenshots/1-battle.jpg)

## The climb

- **A branching room map** — every run generates a fresh 12-floor tower:
  battles ⚔️, elites 💀 (they drop relics), rest sites 🔥 (heal or upgrade a
  card), shops 🪙 (cards, relics, potions, card removal), mysteries ❓ (six
  written events with real choices), treasure 🎁, and the boss 👁️ on top.
  The map stays on screen during combat, so you always see the road ahead.
- **Turn-based card combat** — draw 5, spend 3 Energy, read the intent icon
  above each enemy (exactly what it will do: attack numbers, Block, buffs,
  debuffs). Block, Venom (poison through Block), Might, Dimmed and Exposed
  interact; HP carries between fights, so every point matters.
- **Deckbuilding** — 38 original cards across attacks, skills and powers in
  three rarities, each with an upgraded form; win a fight, draft 1 of 3 (or
  skip to stay lean). Remove starters at the shop, upgrade at rest sites.
- **Relics & potions** — 12 relics (a Phoenix Feather that cheats death, a
  War Drum that makes every third attack boom, a Lucky Die that widens every
  draft…) and 6 potions in three belt slots.
- **A full run, win or die** — 13 enemy types across three tiers, two elites
  and a 185-HP boss; settlement screen with score and a C–S grade; victory
  unlocks **Ascension** runs where the tower hits harder.

![The shifting tower map](screenshots/2-map.jpg)

## Controls

| Input | Action |
| --- | --- |
| Mouse click | Play a card, target an enemy, choose a room, buy, rest |
| 1–9 | Select / play the card in that hand slot |
| E or Space | End turn |
| Esc | Cancel targeting / close panel |
| M | Mute / unmute |

Hover anything — cards, relics, potions, intents, status chips — for a
tooltip. The deck, draw pile and discard pile are all one click to inspect.

## Running it

The game is static files under `game/` with no build step and no network
requests — every sprite and card illustration is SVG drawn in code, every
sound is synthesised with WebAudio. Serve it locally with Node 22:

```sh
node serve.ts        # then open http://localhost:8080
```

Any static HTTP server pointed at `game/` works just as well. Runs are
seeded (`?seed=7` replays the same tower), and deterministic screenshot
states are built in, e.g. `http://localhost:8080/?shot=battle&seed=7`
(also `map`, `reward`, `boss`).

## Layout

- `game/index.html` — the page; loads `game/style.css` and `game/src/main.js`
- `game/src/main.js` — run state, map generation, combat engine, rendering, input, screenshot states
- `game/src/data.js` — all content: 38 cards, 13 enemies, encounters, 12 relics, 6 potions, 6 events
- `game/src/art.js` — inline-SVG card art, hero and enemy sprites, title art
- `game/src/sound.js` — WebAudio-synthesised effects (no audio files)
- `game/src/rng.js` — seeded randomness (mulberry32)
- `main.ts` — builds the make.fun entry (`game/` + `screenshots/` + dossier)
- `serve.ts` — tiny local static server
- `shots.json` — the screenshot list

## License

MIT — see [LICENSE](LICENSE).
