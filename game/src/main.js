// VOID SALVAGE — boot and game loop. One job: wire input, world, sound and render.
// Played live: requestAnimationFrame with a fixed-step accumulator (1/60 s), so
// the game runs the same on any display. With ?shot=start|play|surge|end&seed=N
// it instead stages that one deterministic frame and stops — that is how the
// screenshots are taken: a real frame of the real rules, never posed by hand.
import { FIELD, STEP } from './config.js';
import { createWorld, resetRun, stepWorld } from './world.js';
import { render } from './render.js';
import { Input } from './input.js';
import { sounds } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const shotName = params.get('shot');
const seedParam = Number(params.get('seed') || '1');

function fitCanvas() {
  const scale = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height);
  canvas.style.width = `${Math.floor(FIELD.width * scale)}px`;
  canvas.style.height = `${Math.floor(FIELD.height * scale)}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

function loadBest() {
  try {
    return Number(window.localStorage.getItem('void-salvage-best') || '0') || 0;
  } catch {
    return 0;
  }
}

function saveBest(best) {
  try {
    window.localStorage.setItem('void-salvage-best', String(best));
  } catch {
    // Hosting may block storage; the best score is a nicety, not the game.
  }
}

function playEvents(events, world) {
  for (const e of events) {
    if (e === 'shoot') sounds.shoot();
    else if (e === 'collect') sounds.collect(world.combo);
    else if (e === 'explosion') sounds.explosion(false);
    else if (e === 'hit') sounds.hit();
    else if (e === 'wave') sounds.wave();
    else if (e === 'powerup') sounds.powerup();
    else if (e === 'dash') sounds.dash();
    else if (e === 'gameover') sounds.gameOver();
  }
}

if (shotName) {
  // Screenshot mode: one staged frame, then stop. No audio, no clock.
  const world = stageShot(shotName, seedParam);
  render(ctx, world);
  document.title = `VOID SALVAGE — ${shotName}`;
} else {
  const input = new Input();
  input.attach(canvas);
  const world = createWorld((Math.random() * 0x7fffffff) | 0);
  world.best = loadBest();

  let last = performance.now();
  let acc = 0;

  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    input.time = now / 1000;

    if (input.mutePressed) sounds.setMuted(!sounds.muted);

    if (world.screen === 'title') {
      if (input.confirmPressed) {
        sounds.ensure();
        resetRun(world);
        world.screen = 'play';
      }
    } else if (world.screen === 'play') {
      if (input.pausePressed) {
        world.screen = 'paused';
      } else {
        acc += dt;
        let steps = 0;
        while (acc >= STEP && steps < 5) {
          const events = stepWorld(
            world,
            {
              mx: input.axisX(),
              my: input.axisY(),
              mouseX: input.mouse.x,
              mouseY: input.mouse.y,
              mouseActive: input.mouseActive,
              dash: input.dashPressed,
            },
            STEP,
          );
          playEvents(events, world);
          acc -= STEP;
          steps += 1;
          if (world.screen === 'over') {
            saveBest(world.best);
            break;
          }
        }
        if (steps === 5) acc = 0;
      }
    } else if (world.screen === 'paused') {
      if (input.pausePressed) world.screen = 'play';
    } else if (world.screen === 'over') {
      if (input.restartPressed) {
        sounds.ensure();
        resetRun(world);
        world.screen = 'play';
      }
    }

    render(ctx, world);
    input.endFrame();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
