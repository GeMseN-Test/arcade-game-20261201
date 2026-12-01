// World — one job: the rules of VOID SALVAGE, with no drawing and no DOM.
// A salvage drone collects star-shards, dodges and shoots tumbling rocks, and
// climbs waves. Pure logic: given a state and an input, stepWorld advances it
// one fixed step and returns the events that step caused (for sounds).
import { createRng, range, pick, chance } from './random.js';
import { FIELD, PLAYER, SCORE, COMBO, BULLET, waveSpec } from './config.js';
import { spawnExplosion, spawnSparkle, spawnTrail, addFloat, updateParticles, updateFloats } from './particles.js';

const ROCK_SIZES = [
  { key: 'L', radius: 34, hp: 3, speed: 0.8 },
  { key: 'M', radius: 24, hp: 2, speed: 1.0 },
  { key: 'S', radius: 15, hp: 1, speed: 1.35 },
];
const POWER_TYPES = ['shield', 'magnet', 'double'];

function makeStars(rng) {
  const stars = [];
  for (let i = 0; i < 130; i += 1) {
    stars.push({
      x: range(rng, 0, FIELD.width),
      y: range(rng, 0, FIELD.height),
      r: range(rng, 0.6, 2.2),
      phase: range(rng, 0, Math.PI * 2),
      speed: range(rng, 0.6, 2.4),
    });
  }
  return stars;
}

function makeRock(rng, spec, wave) {
  const size = pick(rng, [ROCK_SIZES[0], ROCK_SIZES[0], ROCK_SIZES[1], ROCK_SIZES[1], ROCK_SIZES[2]]);
  const edge = rng();
  let x;
  let y;
  let vx;
  let vy;
  const speed = spec.rockSpeed * size.speed * range(rng, 0.8, 1.25);
  if (edge < 0.6) {
    x = range(rng, 40, FIELD.width - 40);
    y = -size.radius - 4;
    vx = range(rng, -50, 50);
    vy = speed;
  } else if (edge < 0.8) {
    x = -size.radius - 4;
    y = range(rng, 40, FIELD.height * 0.6);
    vx = speed * range(rng, 0.5, 1);
    vy = speed * range(rng, 0.2, 0.7);
  } else {
    x = FIELD.width + size.radius + 4;
    y = range(rng, 40, FIELD.height * 0.6);
    vx = -speed * range(rng, 0.5, 1);
    vy = speed * range(rng, 0.2, 0.7);
  }
  const verts = [];
  const n = 7 + Math.floor(rng() * 3);
  for (let i = 0; i < n; i += 1) verts.push(range(rng, 0.72, 1.08));
  return {
    kind: 'rock', size: size.key, x, y, vx, vy,
    radius: size.radius, hp: size.hp + (wave >= 5 && size.key === 'L' ? 1 : 0),
    angle: range(rng, 0, Math.PI * 2), spin: range(rng, -1.6, 1.6),
    verts, nearMissed: false,
  };
}

function makeShard(rng, x, y) {
  return {
    kind: 'shard',
    x: x === undefined ? range(rng, 30, FIELD.width - 30) : x,
    y: y === undefined ? -16 : y,
    vx: range(rng, -14, 14),
    vy: range(rng, 42, 92),
    radius: 10,
    phase: range(rng, 0, Math.PI * 2),
  };
}

function makePowerup(rng, x, y) {
  return {
    kind: 'powerup', type: pick(rng, POWER_TYPES),
    x, y, vy: 58, radius: 14, phase: range(rng, 0, Math.PI * 2),
  };
}

export function createWorld(seed) {
  const world = {
    seed,
    rng: createRng(seed),
    time: 0,
    screen: 'title',
    score: 0,
    best: 0,
    lives: PLAYER.startLives,
    wave: 1,
    combo: 1,
    comboTimer: 0,
    shardsCollected: 0,
    quota: waveSpec(1).shardQuota,
    player: null,
    bullets: [],
    shards: [],
    rocks: [],
    powerups: [],
    particles: [],
    floats: [],
    stars: [],
    shake: 0,
    flash: 0,
    banner: null,
    breather: 0,
    rockTimer: 0.9,
    shardTimer: 0.4,
    overReason: '',
    stats: { rocksDestroyed: 0, nearMiss: 0, shots: 0 },
  };
  resetRun(world);
  return world;
}

// A fresh run: same seed, same opening. Keeps the best score and the starfield.
export function resetRun(world) {
  world.rng = createRng(world.seed);
  world.time = 0;
  world.score = 0;
  world.lives = PLAYER.startLives;
  world.wave = 1;
  world.combo = 1;
  world.comboTimer = 0;
  world.shardsCollected = 0;
  world.quota = waveSpec(1).shardQuota;
  world.player = {
    x: FIELD.width / 2, y: FIELD.height * 0.72,
    vx: 0, vy: 0, angle: -Math.PI / 2,
    fireTimer: 0.3, dashTimer: 0, dashCd: 0, dashX: 0, dashY: -1,
    invuln: 0, shield: false, magnetTimer: 0, doubleTimer: 0,
  };
  world.bullets = [];
  world.shards = [];
  world.rocks = [];
  world.powerups = [];
  world.particles = [];
  world.floats = [];
  world.shake = 0;
  world.flash = 0;
  world.banner = null;
  world.breather = 0;
  world.rockTimer = 0.9;
  world.shardTimer = 0.4;
  world.overReason = '';
  world.stats = { rocksDestroyed: 0, nearMiss: 0, shots: 0 };
  world.stars = makeStars(world.rng);
}

function dist(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

// One fixed step of play. `input` is { mx, my, mouseX, mouseY, mouseActive, dash }.
// Returns the events this step caused: shoot, collect, explosion, hit, wave,
// powerup, nearmiss, dash, shieldBreak, gameover.
export function stepWorld(world, input, dt) {
  const events = [];
  const p = world.player;
  const spec = waveSpec(world.wave);
  world.time += dt;

  // --- timers ---
  if (p.invuln > 0) p.invuln -= dt;
  if (p.dashCd > 0) p.dashCd -= dt;
  if (p.magnetTimer > 0) p.magnetTimer -= dt;
  if (p.doubleTimer > 0) p.doubleTimer -= dt;
  if (world.comboTimer > 0) {
    world.comboTimer -= dt;
    if (world.comboTimer <= 0) world.combo = 1;
  }
  if (world.shake > 0) world.shake = Math.max(0, world.shake - dt * 26);
  if (world.flash > 0) world.flash = Math.max(0, world.flash - dt * 1.4);
  if (world.banner) {
    world.banner.timer -= dt;
    if (world.banner.timer <= 0) world.banner = null;
  }
  if (world.breather > 0) world.breather -= dt;

  // --- steering ---
  let tx = input.mx * PLAYER.speed;
  let ty = input.my * PLAYER.speed;
  if (input.mouseActive) {
    tx = clamp((input.mouseX - p.x) * 7, -PLAYER.speed, PLAYER.speed);
    ty = clamp((input.mouseY - p.y) * 7, -PLAYER.speed, PLAYER.speed);
  }
  if (input.dash && p.dashCd <= 0 && (tx !== 0 || ty !== 0)) {
    const len = Math.hypot(tx, ty) || 1;
    p.dashX = tx / len;
    p.dashY = ty / len;
    p.dashTimer = PLAYER.dashTime;
    p.dashCd = PLAYER.dashCooldown;
    p.invuln = Math.max(p.invuln, PLAYER.dashTime + 0.05);
    events.push('dash');
    spawnTrail(world.particles, p.x, p.y, '#ff4fd8');
  }
  if (p.dashTimer > 0) {
    p.dashTimer -= dt;
    p.vx = p.dashX * PLAYER.dashSpeed;
    p.vy = p.dashY * PLAYER.dashSpeed;
  } else {
    const k = Math.min(1, dt * 14);
    p.vx += (tx - p.vx) * k;
    p.vy += (ty - p.vy) * k;
  }
  p.x = clamp(p.x + p.vx * dt, PLAYER.radius, FIELD.width - PLAYER.radius);
  p.y = clamp(p.y + p.vy * dt, PLAYER.radius, FIELD.height - PLAYER.radius);
  if (Math.hypot(p.vx, p.vy) > 40) p.angle = Math.atan2(p.vy, p.vx);
  if (Math.hypot(p.vx, p.vy) > 60) {
    spawnTrail(world.particles, p.x - Math.cos(p.angle) * 18, p.y - Math.sin(p.angle) * 18, '#ff4fd8');
  }

  // --- auto-fire ---
  p.fireTimer -= dt;
  if (p.fireTimer <= 0) {
    p.fireTimer = PLAYER.fireInterval;
    const nx = Math.cos(p.angle);
    const ny = Math.sin(p.angle);
    world.bullets.push({
      kind: 'bullet',
      x: p.x + nx * 22, y: p.y + ny * 22,
      vx: nx * PLAYER.bulletSpeed, vy: ny * PLAYER.bulletSpeed,
      radius: BULLET.radius, life: 0.9,
    });
    world.stats.shots += 1;
    events.push('shoot');
  }

  // --- spawning ---
  if (world.breather <= 0) {
    world.shardTimer -= dt;
    if (world.shardTimer <= 0) {
      world.shardTimer = spec.shardInterval * range(world.rng, 0.7, 1.3);
      world.shards.push(makeShard(world.rng));
    }
    world.rockTimer -= dt;
    if (world.rockTimer <= 0 && world.rocks.length < spec.maxRocks) {
      world.rockTimer = spec.rockInterval * range(world.rng, 0.75, 1.25);
      world.rocks.push(makeRock(world.rng, spec, world.wave));
    }
  }

  // --- bullets ---
  for (let i = world.bullets.length - 1; i >= 0; i -= 1) {
    const b = world.bullets[i];
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.life -= dt;
    if (b.life <= 0 || b.x < -20 || b.x > FIELD.width + 20 || b.y < -20 || b.y > FIELD.height + 20) {
      world.bullets.splice(i, 1);
    }
  }

  // --- shards ---
  for (let i = world.shards.length - 1; i >= 0; i -= 1) {
    const s = world.shards[i];
    s.phase += dt * 3;
    if (p.magnetTimer > 0) {
      const d = dist(s.x, s.y, p.x, p.y);
      if (d < 240 && d > 1) {
        s.vx += ((p.x - s.x) / d) * 900 * dt;
        s.vy += ((p.y - s.y) / d) * 900 * dt;
      }
    }
    s.x += (s.vx + Math.sin(s.phase) * 26) * dt;
    s.y += s.vy * dt;
    if (s.y > FIELD.height + 24) world.shards.splice(i, 1);
  }

  // --- rocks ---
  for (let i = world.rocks.length - 1; i >= 0; i -= 1) {
    const r = world.rocks[i];
    r.x += r.vx * dt;
    r.y += r.vy * dt;
    r.angle += r.spin * dt;
    if (r.y > FIELD.height + 60 || r.x < -70 || r.x > FIELD.width + 70) {
      world.rocks.splice(i, 1);
    }
  }

  // --- powerups ---
  for (let i = world.powerups.length - 1; i >= 0; i -= 1) {
    const u = world.powerups[i];
    u.phase += dt * 3;
    u.y += u.vy * dt;
    if (u.y > FIELD.height + 24) world.powerups.splice(i, 1);
  }

  // --- bullets vs rocks ---
  for (let i = world.bullets.length - 1; i >= 0; i -= 1) {
    const b = world.bullets[i];
    let spent = false;
    for (let j = world.rocks.length - 1; j >= 0; j -= 1) {
      const r = world.rocks[j];
      if (dist(b.x, b.y, r.x, r.y) < b.radius + r.radius) {
        r.hp -= 1;
        spent = true;
        spawnSparkle(world.particles, b.x, b.y, '#ffe95e', 4);
        if (r.hp <= 0) {
          world.rocks.splice(j, 1);
          world.stats.rocksDestroyed += 1;
          world.score += SCORE.rock * (p.doubleTimer > 0 ? 2 : 1);
          spawnExplosion(world.particles, r.x, r.y, '#ff9a3c', r.size === 'L' ? 22 : 12, 260);
          events.push('explosion');
          if (chance(world.rng, 0.4)) world.shards.push(makeShard(world.rng, r.x, r.y));
          if (chance(world.rng, 0.1)) world.powerups.push(makePowerup(world.rng, r.x, r.y));
        }
        break;
      }
    }
    if (spent) world.bullets.splice(i, 1);
  }

  // --- player vs shards ---
  for (let i = world.shards.length - 1; i >= 0; i -= 1) {
    const s = world.shards[i];
    if (dist(s.x, s.y, p.x, p.y) < s.radius + PLAYER.radius) {
      world.shards.splice(i, 1);
      const value = SCORE.shard * world.combo * (p.doubleTimer > 0 ? 2 : 1);
      world.score += value;
      world.shardsCollected += 1;
      world.combo = Math.min(COMBO.max, world.combo + 1);
      world.comboTimer = COMBO.windowSeconds;
      spawnSparkle(world.particles, s.x, s.y, '#39e6ff', 8);
      addFloat(world.floats, s.x, s.y - 14, `+${value}`, '#39e6ff', 19);
      events.push('collect');
      if (world.shardsCollected >= world.quota) {
        world.wave += 1;
        world.shardsCollected = 0;
        world.quota = waveSpec(world.wave).shardQuota;
        world.score += SCORE.waveBonus;
        world.breather = 1.2;
        world.banner = { text: `WAVE ${world.wave}`, sub: `+${SCORE.waveBonus} WAVE BONUS`, timer: 1.6 };
        events.push('wave');
      }
    }
  }

  // --- player vs powerups ---
  for (let i = world.powerups.length - 1; i >= 0; i -= 1) {
    const u = world.powerups[i];
    if (dist(u.x, u.y, p.x, p.y) < u.radius + PLAYER.radius) {
      world.powerups.splice(i, 1);
      if (u.type === 'shield') {
        p.shield = true;
        addFloat(world.floats, p.x, p.y - 26, 'SHIELD UP', '#4fd8ff', 20);
      } else if (u.type === 'magnet') {
        p.magnetTimer = 6;
        addFloat(world.floats, p.x, p.y - 26, 'MAGNET 6s', '#7dff6a', 20);
      } else {
        p.doubleTimer = 8;
        addFloat(world.floats, p.x, p.y - 26, 'DOUBLE SCORE 8s', '#ffc93c', 20);
      }
      spawnSparkle(world.particles, u.x, u.y, '#ffffff', 10);
      events.push('powerup');
    }
  }

  // --- player vs rocks: near-miss pays, a hit costs a life ---
  for (let i = world.rocks.length - 1; i >= 0; i -= 1) {
    const r = world.rocks[i];
    const d = dist(r.x, r.y, p.x, p.y);
    const touch = r.radius + PLAYER.radius;
    if (!r.nearMissed && d < touch + 30 && d > touch) {
      r.nearMissed = true;
      const value = SCORE.nearMiss * (p.doubleTimer > 0 ? 2 : 1);
      world.score += value;
      world.stats.nearMiss += 1;
      addFloat(world.floats, p.x, p.y - 26, `CLOSE! +${value}`, '#ffd94d', 18);
      events.push('nearmiss');
    }
    if (d < touch && p.invuln <= 0 && p.dashTimer <= 0) {
      world.rocks.splice(i, 1);
      spawnExplosion(world.particles, r.x, r.y, '#ff9a3c', 20, 300);
      if (p.shield) {
        p.shield = false;
        p.invuln = 1.2;
        addFloat(world.floats, p.x, p.y - 30, 'SHIELD DOWN', '#4fd8ff', 20);
        events.push('shieldBreak');
      } else {
        world.lives -= 1;
        world.combo = 1;
        world.comboTimer = 0;
        world.shake = 15;
        world.flash = 0.55;
        world.overReason = 'HIT BY ASTEROID';
        spawnExplosion(world.particles, p.x, p.y, '#ff4fd8', 30, 340);
        events.push('hit');
        if (world.lives <= 0) {
          world.screen = 'over';
          world.best = Math.max(world.best, world.score);
          events.push('gameover');
        } else {
          p.invuln = PLAYER.invulnTime;
        }
      }
    }
  }

  updateParticles(world.particles, dt);
  updateFloats(world.floats, dt);
  return events;
}
