// Shot staging — one job: drive the real rules to a fixed frame for each screenshot.
// Each scene plays the actual game forward from a fresh world for a fixed number
// of steps, steered by a small autopilot, so the frame is what a short real game
// looks like — and the same seed always gives the same frame. No scene is posed.
import { FIELD, STEP } from './config.js';
import { createWorld, resetRun, stepWorld } from './world.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 26;
const SURGE_SECONDS = 68;
const END_LIMIT_SECONDS = 600;
const SAMPLE = 1 / 30;
const AVOID_RADIUS = 170;

// Steer toward the nearest shard; when `avoid` is on, push away from close rocks
// and dash out when one is nearly on top of the drone. With `avoid` off the pilot
// chases shards blindly, like a hurried player — and gets caught.
function autopilot(world, avoid) {
  const p = world.player;
  let shard = null;
  for (const s of world.shards) {
    if (!shard || s.y > shard.y) shard = s;
  }
  let mx = 0;
  let my = 0;
  if (shard) {
    mx = Math.max(-1, Math.min(1, (shard.x - p.x) / 90));
    my = Math.max(-1, Math.min(1, (shard.y - p.y) / 90));
  }
  let dash = false;
  if (avoid) {
    let threat = null;
    let threatD = Infinity;
    for (const r of world.rocks) {
      const d = Math.hypot(r.x - p.x, r.y - p.y);
      if (d < threatD) {
        threatD = d;
        threat = r;
      }
    }
    if (threat && threatD < AVOID_RADIUS) {
      const away = Math.atan2(p.y - threat.y, p.x - threat.x);
      const strength = 1 - threatD / AVOID_RADIUS;
      mx += Math.cos(away) * strength * 1.6;
      my += Math.sin(away) * strength * 1.6;
      // A rock right above the drone: slide sideways instead of into it.
      if (threat.y < p.y && Math.abs(threat.x - p.x) < 70) {
        mx += (threat.x < p.x ? 1 : -1) * 0.9;
      }
      if (threatD < 64) dash = true;
    }
  }
  const len = Math.hypot(mx, my);
  if (len > 1) {
    mx /= len;
    my /= len;
  }
  return { mx, my, mouseX: 0, mouseY: 0, mouseActive: false, dash };
}

function runFor(world, seconds, avoid) {
  const steps = Math.floor(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    if (world.screen === 'over') break;
    stepWorld(world, autopilot(world, avoid), STEP);
  }
}

// Set `world` to the named scene and return it: start (title over a live field),
// play (mid-game action), surge (late wave, dense field) or end (game over).
export function stageShot(name, seed) {
  const world = createWorld(seed);
  if (name === 'start') {
    runFor(world, START_SECONDS, true);
    world.screen = 'title';
  } else if (name === 'play') {
    resetRun(world);
    world.screen = 'play';
    runFor(world, PLAY_SECONDS, true);
    world.screen = 'play';
  } else if (name === 'surge') {
    resetRun(world);
    world.screen = 'play';
    runFor(world, SURGE_SECONDS, true);
    world.screen = 'play';
  } else {
    // end: the blind pilot keeps chasing shards until the rocks catch it.
    resetRun(world);
    world.screen = 'play';
    runFor(world, END_LIMIT_SECONDS, false);
    world.screen = 'over';
  }
  world.best = Math.max(world.best, world.score);
  world.shake = 0;
  world.flash = 0;
  return world;
}
