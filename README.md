# Mothlight Vale

[![best-survival-game-20261130-2200](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/reyxnal/makefun-best-survival-game-20261130-2200/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/reyxnal/makefun-best-survival-game-20261130-2200/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)

A tiny survival game set in a firefly-lit forest vale. By day you gather amber
resin from pines, red-cap mushrooms, and fireflies, with a friendly ember-moth
companion fluttering at your side. Before dark you craft: a campfire hearth
where mushrooms become filling cooked snacks, lanterns that push back the
night, and thorn fences that block the shadow moths. At night the moths come —
drawn to your lantern light, biting whatever they reach — and your ember-moth
flutters in warning while campfire warmth holds them back. Shoo a moth twice
and it drops moth silk — weave two silk into a bandage to heal, or string
three silk into a moth net that traps moths touching it for a few seconds.
Spend resin on
light, walls, or the fire, eat before hunger drains your health, and survive
as many nights as you can. Each night the moths come faster and in greater
numbers.

## How to play

Serve the `game/` folder with any static file server and open `index.html`
in a desktop browser.

- **WASD / arrow keys** — move
- **E** or click — gather resin, mushrooms, fireflies
- **1** — build a lantern (2 resin + 1 firefly)
- **2** — build a thorn fence (2 resin)
- **4** — build or stoke the campfire hearth (3 resin to build, 1 to stoke)
- **3** — cook a mushroom snack at the campfire (2 mushrooms)
- **F** — eat a snack
- **Space** — shoo a shadow moth (twice shooed, it drops moth silk)
- **5** — weave a bandage (2 moth silk)
- **6** — string a moth net (3 moth silk; traps moths that touch it)
- **B** — use a bandage to restore health
- **G** — throw a firefly lure
- **H** — feed your ember-moth a snack
- **R** — restart after game over

## Layout

- `game/index.html` — the page
- `game/src/world.js` — terrain, gatherables, day-night clock
- `game/src/player.js` — movement, hunger, health, satchel
- `game/src/creatures.js` — fireflies and shadow moths
- `game/src/crafting.js` — lanterns, fences, snacks
- `game/src/hud.js` — health, hunger, inventory, clock panels
- `game/src/audio.js` — WebAudio chimes made in code
- `game/src/main.js` — game loop, input, camera, screenshot poses
- `main.ts` — hands the game in (copies `game/` + `screenshots/`, writes the dossier)

MIT licensed. Original names, art, and sounds.
