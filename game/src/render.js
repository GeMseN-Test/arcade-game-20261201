// Render — one job: draw the world on the canvas, nothing else.
// HUD, title, pause and game-over screens all live here. It never changes state,
// never reads input, never plays sound. All text on screen is English.
import { FIELD, PLAYER, COLORS, COMBO, BULLET } from './config.js';
import { drawParticles, drawFloats } from './particles.js';

const FONT = 'Arial, Helvetica, sans-serif';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawBackground(ctx, world) {
  const g = ctx.createLinearGradient(0, 0, 0, FIELD.height);
  g.addColorStop(0, COLORS.bgTop);
  g.addColorStop(1, COLORS.bgBottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  // Nebula blobs: fixed spots, soft light.
  const blobs = [
    [240, 150, 320, 'rgba(88, 40, 180, 0.20)'],
    [1050, 520, 360, 'rgba(20, 120, 140, 0.16)'],
    [880, 110, 240, 'rgba(200, 40, 130, 0.12)'],
  ];
  for (const [x, y, r, color] of blobs) {
    const rg = ctx.createRadialGradient(x, y, 0, x, y, r);
    rg.addColorStop(0, color);
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rg;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // Twinkling starfield.
  for (const s of world.stars) {
    const a = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(world.time * s.speed + s.phase));
    ctx.globalAlpha = a;
    ctx.fillStyle = '#cfe4ff';
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawShard(ctx, s) {
  ctx.save();
  ctx.translate(s.x, s.y);
  ctx.rotate(Math.sin(s.phase) * 0.35);
  ctx.shadowColor = COLORS.shard;
  ctx.shadowBlur = 14;
  ctx.fillStyle = COLORS.shard;
  ctx.beginPath();
  ctx.moveTo(0, -11);
  ctx.lineTo(8, 0);
  ctx.lineTo(0, 11);
  ctx.lineTo(-8, 0);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = COLORS.shardCore;
  ctx.beginPath();
  ctx.moveTo(0, -5);
  ctx.lineTo(3.5, 0);
  ctx.lineTo(0, 5);
  ctx.lineTo(-3.5, 0);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawRock(ctx, r) {
  ctx.save();
  ctx.translate(r.x, r.y);
  ctx.rotate(r.angle);
  ctx.beginPath();
  for (let i = 0; i < r.verts.length; i += 1) {
    const a = (i / r.verts.length) * Math.PI * 2;
    const rad = r.radius * r.verts[i];
    if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
    else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
  }
  ctx.closePath();
  ctx.fillStyle = COLORS.rock;
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = COLORS.rockEdge;
  ctx.stroke();
  ctx.fillStyle = COLORS.rockDark;
  ctx.beginPath();
  ctx.arc(-r.radius * 0.3, -r.radius * 0.2, r.radius * 0.22, 0, Math.PI * 2);
  ctx.arc(r.radius * 0.35, r.radius * 0.3, r.radius * 0.16, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawPowerup(ctx, u) {
  const colors = { shield: COLORS.shield, magnet: COLORS.magnet, double: COLORS.double };
  const color = colors[u.type];
  const bob = Math.sin(u.phase) * 3;
  ctx.save();
  ctx.translate(u.x, u.y + bob);
  ctx.shadowColor = color;
  ctx.shadowBlur = 12;
  ctx.fillStyle = 'rgba(6, 10, 26, 0.9)';
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(0, 0, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.fillStyle = color;
  ctx.font = `800 13px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(u.type === 'shield' ? 'S' : u.type === 'magnet' ? 'M' : 'x2', 0, 0.5);
  ctx.restore();
}

function drawPlayer(ctx, world) {
  const p = world.player;
  ctx.save();
  ctx.translate(p.x, p.y);
  if (p.invuln > 0 && Math.floor(world.time * 14) % 2 === 0) ctx.globalAlpha = 0.35;
  ctx.rotate(p.angle);
  // Engine flame.
  const flame = 12 + Math.sin(world.time * 34) * 5;
  ctx.fillStyle = '#ffb13c';
  ctx.beginPath();
  ctx.moveTo(-14, -5);
  ctx.lineTo(-14 - flame, 0);
  ctx.lineTo(-14, 5);
  ctx.closePath();
  ctx.fill();
  // Dart hull.
  ctx.shadowColor = COLORS.player;
  ctx.shadowBlur = 16;
  ctx.fillStyle = COLORS.player;
  ctx.beginPath();
  ctx.moveTo(22, 0);
  ctx.lineTo(-12, -13);
  ctx.lineTo(-7, 0);
  ctx.lineTo(-12, 13);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = COLORS.playerCore;
  ctx.beginPath();
  ctx.arc(6, 0, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  if (p.shield) {
    ctx.save();
    ctx.strokeStyle = COLORS.shield;
    ctx.globalAlpha = 0.75 + 0.25 * Math.sin(world.time * 6);
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 26, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

function drawMiniDrone(ctx, x, y, scale, alive) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.globalAlpha = alive ? 1 : 0.25;
  ctx.fillStyle = COLORS.player;
  ctx.beginPath();
  ctx.moveTo(14, 0);
  ctx.lineTo(-9, -8);
  ctx.lineTo(-5, 0);
  ctx.lineTo(-9, 8);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawHUD(ctx, world) {
  const p = world.player;
  ctx.save();
  ctx.textBaseline = 'alphabetic';
  // Score, top centre.
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.dim;
  ctx.font = `700 15px ${FONT}`;
  ctx.fillText('S C O R E', FIELD.width / 2, 30);
  ctx.fillStyle = COLORS.text;
  ctx.font = `800 46px ${FONT}`;
  ctx.fillText(String(world.score).padStart(6, '0'), FIELD.width / 2, 72);
  ctx.fillStyle = COLORS.dim;
  ctx.font = `700 13px ${FONT}`;
  ctx.fillText(`HI  ${String(Math.max(world.best, world.score)).padStart(6, '0')}`, FIELD.width / 2, 94);
  // Combo bar under the score.
  if (world.combo > 1) {
    const w = 130;
    const frac = world.comboTimer / COMBO.windowSeconds;
    ctx.fillStyle = 'rgba(255, 217, 77, 0.25)';
    roundRect(ctx, FIELD.width / 2 - w / 2, 104, w, 7, 3.5);
    ctx.fill();
    ctx.fillStyle = COLORS.gold;
    roundRect(ctx, FIELD.width / 2 - w / 2, 104, w * frac, 7, 3.5);
    ctx.fill();
    ctx.fillStyle = COLORS.gold;
    ctx.font = `800 16px ${FONT}`;
    ctx.fillText(`COMBO x${world.combo}`, FIELD.width / 2, 132);
  }
  // Lives, top left.
  ctx.textAlign = 'left';
  ctx.fillStyle = COLORS.dim;
  ctx.font = `700 15px ${FONT}`;
  ctx.fillText('LIVES', 28, 30);
  for (let i = 0; i < PLAYER.startLives; i += 1) {
    drawMiniDrone(ctx, 44 + i * 34, 56, 1, i < world.lives);
  }
  // Wave, top right.
  ctx.textAlign = 'right';
  ctx.fillStyle = COLORS.dim;
  ctx.font = `700 15px ${FONT}`;
  ctx.fillText('WAVE', FIELD.width - 28, 30);
  ctx.fillStyle = COLORS.text;
  ctx.font = `800 40px ${FONT}`;
  ctx.fillText(String(world.wave), FIELD.width - 28, 68);
  ctx.fillStyle = COLORS.dim;
  ctx.font = `700 13px ${FONT}`;
  ctx.fillText(`SHARDS ${world.shardsCollected}/${world.quota}`, FIELD.width - 28, 92);
  // Dash cooldown, bottom left.
  ctx.textAlign = 'left';
  const dashFrac = p.dashCd > 0 ? 1 - p.dashCd / 1.5 : 1;
  ctx.fillStyle = COLORS.dim;
  ctx.font = `700 13px ${FONT}`;
  ctx.fillText('DASH [SPACE]', 28, FIELD.height - 44);
  ctx.fillStyle = 'rgba(255, 79, 216, 0.25)';
  roundRect(ctx, 28, FIELD.height - 36, 110, 7, 3.5);
  ctx.fill();
  ctx.fillStyle = COLORS.player;
  roundRect(ctx, 28, FIELD.height - 36, 110 * dashFrac, 7, 3.5);
  ctx.fill();
  // Active power-ups, bottom right.
  ctx.textAlign = 'right';
  let py = FIELD.height - 30;
  ctx.font = `800 15px ${FONT}`;
  if (p.shield) {
    ctx.fillStyle = COLORS.shield;
    ctx.fillText('SHIELD', FIELD.width - 28, py);
    py -= 22;
  }
  if (p.magnetTimer > 0) {
    ctx.fillStyle = COLORS.magnet;
    ctx.fillText(`MAGNET ${Math.ceil(p.magnetTimer)}s`, FIELD.width - 28, py);
    py -= 22;
  }
  if (p.doubleTimer > 0) {
    ctx.fillStyle = COLORS.double;
    ctx.fillText(`DOUBLE SCORE ${Math.ceil(p.doubleTimer)}s`, FIELD.width - 28, py);
  }
  // Wave banner.
  if (world.banner) {
    const t = world.banner.timer;
    const pop = t > 1.3 ? 1 + (t - 1.3) * 1.6 : 1;
    ctx.globalAlpha = Math.min(1, t / 0.4);
    ctx.textAlign = 'center';
    ctx.fillStyle = COLORS.gold;
    ctx.font = `800 ${Math.round(64 * pop)}px ${FONT}`;
    ctx.fillText(world.banner.text, FIELD.width / 2, 330);
    ctx.fillStyle = COLORS.text;
    ctx.font = `700 22px ${FONT}`;
    ctx.fillText(world.banner.sub, FIELD.width / 2, 366);
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

function drawTitle(ctx, world) {
  ctx.save();
  ctx.fillStyle = 'rgba(4, 6, 18, 0.62)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.player;
  ctx.font = `800 92px ${FONT}`;
  ctx.shadowColor = COLORS.player;
  ctx.shadowBlur = 34;
  ctx.fillText('VOID SALVAGE', FIELD.width / 2, 250);
  ctx.shadowBlur = 0;
  ctx.fillStyle = COLORS.text;
  ctx.font = `700 26px ${FONT}`;
  ctx.fillText('COLLECT THE SHARDS  ·  DODGE THE ROCKS', FIELD.width / 2, 300);
  ctx.fillStyle = COLORS.dim;
  ctx.font = `600 19px ${FONT}`;
  ctx.fillText('MOVE — MOUSE OR WASD / ARROWS      DASH — SPACE', FIELD.width / 2, 380);
  ctx.fillText('SHOOTING IS AUTOMATIC      PAUSE — P      MUTE — M', FIELD.width / 2, 410);
  const blink = 0.65 + 0.35 * Math.sin(world.time * 4);
  ctx.globalAlpha = blink;
  ctx.fillStyle = COLORS.gold;
  ctx.font = `800 24px ${FONT}`;
  ctx.fillText('CLICK OR PRESS ENTER TO START', FIELD.width / 2, 480);
  ctx.globalAlpha = 1;
  if (world.best > 0) {
    ctx.fillStyle = COLORS.dim;
    ctx.font = `700 18px ${FONT}`;
    ctx.fillText(`BEST SCORE  ${world.best}`, FIELD.width / 2, 530);
  }
  ctx.restore();
}

function drawOver(ctx, world) {
  ctx.save();
  ctx.fillStyle = 'rgba(10, 4, 10, 0.66)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.danger;
  ctx.font = `800 84px ${FONT}`;
  ctx.shadowColor = COLORS.danger;
  ctx.shadowBlur = 30;
  ctx.fillText('GAME OVER', FIELD.width / 2, 250);
  ctx.shadowBlur = 0;
  ctx.fillStyle = COLORS.dim;
  ctx.font = `700 20px ${FONT}`;
  ctx.fillText(world.overReason || '', FIELD.width / 2, 292);
  ctx.fillStyle = COLORS.text;
  ctx.font = `700 22px ${FONT}`;
  ctx.fillText('FINAL SCORE', FIELD.width / 2, 350);
  ctx.fillStyle = COLORS.gold;
  ctx.font = `800 64px ${FONT}`;
  ctx.fillText(String(world.score), FIELD.width / 2, 420);
  ctx.fillStyle = COLORS.dim;
  ctx.font = `700 19px ${FONT}`;
  ctx.fillText(
    `BEST ${Math.max(world.best, world.score)}    ·    WAVE ${world.wave}    ·    ROCKS DESTROYED ${world.stats.rocksDestroyed}`,
    FIELD.width / 2,
    470,
  );
  const blink = 0.65 + 0.35 * Math.sin(world.time * 4);
  ctx.globalAlpha = blink;
  ctx.fillStyle = COLORS.text;
  ctx.font = `800 24px ${FONT}`;
  ctx.fillText('PRESS R TO PLAY AGAIN', FIELD.width / 2, 540);
  ctx.restore();
}

function drawPaused(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(4, 6, 18, 0.6)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.text;
  ctx.font = `800 64px ${FONT}`;
  ctx.fillText('PAUSED', FIELD.width / 2, 350);
  ctx.fillStyle = COLORS.dim;
  ctx.font = `700 20px ${FONT}`;
  ctx.fillText('PRESS P TO RESUME', FIELD.width / 2, 396);
  ctx.restore();
}

// One frame: background, world, HUD, then the screen overlay. Applies the
// screen-shake offset and the red hit flash around the world drawing.
export function render(ctx, world) {
  ctx.save();
  ctx.clearRect(0, 0, FIELD.width, FIELD.height);
  if (world.shake > 0) {
    ctx.translate((Math.random() - 0.5) * world.shake, (Math.random() - 0.5) * world.shake);
  }
  drawBackground(ctx, world);
  for (const s of world.shards) drawShard(ctx, s);
  for (const u of world.powerups) drawPowerup(ctx, u);
  for (const r of world.rocks) drawRock(ctx, r);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  if (world.screen !== 'title') {
    for (const b of world.bullets) {
      // A streak, not a dot: the bolt reads at a glance even when shrunk.
      ctx.strokeStyle = COLORS.bullet;
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(b.x - b.vx * BULLET.streak, b.y - b.vy * BULLET.streak);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
      ctx.fillStyle = '#fffbe0';
      ctx.beginPath();
      ctx.arc(b.x, b.y, 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
  if (world.screen !== 'title') drawPlayer(ctx, world);
  drawParticles(ctx, world.particles);
  drawFloats(ctx, world.floats);
  ctx.restore();
  if (world.flash > 0) {
    ctx.save();
    ctx.fillStyle = `rgba(255, 40, 60, ${world.flash * 0.3})`;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.restore();
  }
  if (world.screen !== 'title') drawHUD(ctx, world);
  if (world.screen === 'title') drawTitle(ctx, world);
  else if (world.screen === 'over') drawOver(ctx, world);
  else if (world.screen === 'paused') drawPaused(ctx);
}
