// Particles and floating score text — one job: juice that is only visual.
// Nothing here changes the score, the lives or the wave; it only makes them felt.
// Keep the lists bounded: a long run must never grow them without limit.
function cap(list) {
  if (list.length > 500) list.splice(0, list.length - 500);
}

export function spawnExplosion(list, x, y, color, count, speed) {
  cap(list);
  for (let i = 0; i < count; i += 1) {
    const a = Math.random() * Math.PI * 2;
    const v = speed * (0.3 + Math.random() * 0.7);
    list.push({
      x, y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v,
      life: 0.45 + Math.random() * 0.35,
      maxLife: 0.8,
      size: 2 + Math.random() * 3.5,
      color,
      drag: 2.2,
    });
  }
}

export function spawnSparkle(list, x, y, color, count) {
  for (let i = 0; i < count; i += 1) {
    const a = Math.random() * Math.PI * 2;
    const v = 40 + Math.random() * 120;
    list.push({
      x, y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v - 30,
      life: 0.3 + Math.random() * 0.25,
      maxLife: 0.55,
      size: 1.5 + Math.random() * 2.5,
      color,
      drag: 3.0,
    });
  }
}

export function spawnTrail(list, x, y, color) {
  list.push({
    x, y,
    vx: (Math.random() - 0.5) * 24,
    vy: 30 + Math.random() * 40,
    life: 0.28,
    maxLife: 0.28,
    size: 3 + Math.random() * 2,
    color,
    drag: 1.0,
  });
}

export function addFloat(list, x, y, text, color, size) {
  list.push({ x, y, text, color, size: size || 20, life: 0.9, maxLife: 0.9 });
}

export function updateParticles(list, dt) {
  for (let i = list.length - 1; i >= 0; i -= 1) {
    const p = list[i];
    p.life -= dt;
    if (p.life <= 0) {
      list.splice(i, 1);
      continue;
    }
    const d = Math.max(0, 1 - p.drag * dt);
    p.vx *= d;
    p.vy *= d;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
  }
}

export function updateFloats(list, dt) {
  for (let i = list.length - 1; i >= 0; i -= 1) {
    const f = list[i];
    f.life -= dt;
    f.y -= 42 * dt;
    if (f.life <= 0) list.splice(i, 1);
  }
}

export function drawParticles(ctx, list) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const p of list) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawFloats(ctx, list) {
  ctx.save();
  ctx.textAlign = 'center';
  for (const f of list) {
    ctx.globalAlpha = Math.max(0, f.life / f.maxLife);
    ctx.font = `800 ${f.size}px Arial, sans-serif`;
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.restore();
}
