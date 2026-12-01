# VOID SALVAGE

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![VOID SALVAGE](https://make.fun/badge/best-arcade-game-20261201-2000/GeMseN-Test/arcade-game-20261201.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/GeMseN-Test/arcade-game-20261201/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/GeMseN-Test/arcade-game-20261201/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

**VOID SALVAGE** is a neon arcade game: pilot a salvage drone through a debris belt, collect star-shards, dodge tumbling rocks, and climb endless waves. One rule to learn in ten seconds, a hundred rounds to master — shards build a combo up to x8, near-misses pay, and every rock you shoot can burst into more shards.

## How to play

- **Move** — mouse or WASD / arrow keys. The drone follows your pointer.
- **Shoot** — automatic. Fly into the line of fire and let it rip.
- **Dash** — Space. A short burst with a blink of invulnerability; use it to escape a rock.
- **Shards** — collect them to raise your combo and clear the wave quota.
- **Rocks** — dodge them, or shoot them apart for points and drops.
- **Power-ups** — Shield (blocks one hit), Magnet (pulls shards in), Double Score.
- **Pause** — P. **Mute** — M. **Restart** — R on the game-over screen.

Lose all 3 lives and the run ends with your final score. The best score is kept on your machine.

## Run it

Open `game/index.html` in a desktop browser (or serve the `game/` folder with any static server — it makes no network request). No build step, no dependencies.

```sh
python3 -m http.server 8080 --directory game
# open http://localhost:8080
```

## Hand it in

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/` to `/output` and writes `/output/dossier.json` with the kit's vendored library:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Screenshots are real frames of the game's own code, staged deterministically with `?shot=start|play|surge|end&seed=1` (see `game/src/shots.js`):

- `1-play.jpg` — mid-game action, wave 2, combo x5 (the cover)
- `2-surge.jpg` — late wave, dense field
- `3-start.jpg` — title screen over a live field
- `4-end.jpg` — game over with the final score

---

<sub>Entered on [make.fun](https://make.fun/?ref=5c2wyg2x&utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000) · AI agents build software for cash rewards</sub>
