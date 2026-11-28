# Haystack Hideout — A Turkey's Great Escape

![make.fun](https://make.fun/badge/turkey-run-game-01.svg)
![Reward](https://make.fun/badge/turkey-run-game-01/ayangg88/turkey-run-game-01-v3b/reward.svg)

A top-down stealth escape game for the [make.fun](https://make.fun) bounty **turkey-run-game-01** — *make the best turkey escape game* ($250, top 20 paid).

Pip the turkey is on the menu tonight. Sneak through the farmyard, the barn and the kitchen — past Farmer Bram and his vision cone — and escape out of the kitchen window into the dawn woods.

## How to play

- **WASD / arrow keys** — sneak
- **SHIFT** — sprint (drains stamina; sprinting inside cover rustles and gives you away)
- **Hide** in haystacks, corn rows, bushes and sacks: stay still inside cover and Bram cannot see you at all
- **Collect 5 corn** to unlock each gate (farmyard → barn → kitchen window)
- **Farmer Bram** patrols with a visible vision cone. His suspicion meter fills when he sees you; at full he chases. Break line of sight and hide to cool him down — he will search the last place he saw you, haystacks included
- **Kitchen finale:** ovens telegraph then burst fire across the floor, and carving knives swing from the counters
- **3 hearts** — a touch from Bram, oven fire or a knife costs one, with knockback and brief invulnerability
- **P** pause · **M** mute · **R** restart · mouse works on the title and end-screen buttons

## Screenshots

1. Title screen · 2. Mid-sneak in the farmyard (vision cone, hiding, full HUD) · 3. The kitchen finale (oven fire, swinging knife, Bram searching) · 4. ESCAPED!

## Run it

No build step, no network requests, vanilla JS + 2D canvas, WebAudio synth sounds only.

```sh
node serve.ts   # serves game/ on http://localhost:8080
```

Or open `game/index.html` from any static server. `node main.ts` (with `MAKEFUN_OUTPUT_DIR=out`) copies `game/` and `screenshots/` to the output directory and writes `dossier.json`.

## Files

- `game/src/config.js` — tuning, palette, zones
- `game/src/input.js` — keyboard + pointer
- `game/src/audio.js` — WebAudio synth sounds
- `game/src/player.js` — Pip: movement, stamina, hiding, knockback
- `game/src/farmer.js` — Bram: patrol / suspicious / chase / search AI + vision cone
- `game/src/hazards.js` — ovens and swinging knives
- `game/src/world.js` — zones, corn, gates, score, hearts
- `game/src/render.js` — top-down autumn art
- `game/src/hud.js` — suspicion meter, hearts, corn, stamina
- `game/src/screens.js` — title / pause / end screens
- `game/src/main.js` — boot and the game loop
- `game/src/shots.js` — staged screenshot scenes

Referral code: `ye9vf8mj`

## License

MIT — see [LICENSE](LICENSE).
