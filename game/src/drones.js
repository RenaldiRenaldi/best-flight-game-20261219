// Hostile drones, lock-on boxes, missiles with contrails, tracers and explosions.
import { GREEN, RED, AMBER, clamp } from './config.js';
import { project } from './world.js';

export function droneScreen(g, d) {
  return project(g, d.x, d.y, d.dist);
}

export function drawDrone(ctx, g, d) {
  const p = droneScreen(g, d);
  if (p.x < -90 || p.x > 1370 || p.y < -90 || p.y > 890) return p;
  const s = p.s;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(Math.sin(g.time * 2.2 + d.wob) * 0.22);
  ctx.scale(s, s);
  // rotor arms + spinning discs
  ctx.strokeStyle = '#20262d'; ctx.lineWidth = 6;
  for (const [ax, ay] of [[-44, -20], [44, -20], [-44, 22], [44, 22]]) {
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(ax, ay); ctx.stroke();
    ctx.fillStyle = 'rgba(210,225,235,0.4)';
    ctx.beginPath(); ctx.ellipse(ax, ay, 27, 7, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#39424b';
    ctx.beginPath(); ctx.arc(ax, ay, 6, 0, 6.29); ctx.fill();
  }
  // angular body
  const body = ctx.createLinearGradient(-30, 0, 30, 0);
  body.addColorStop(0, '#31383f'); body.addColorStop(0.5, '#5a646e'); body.addColorStop(1, '#262c33');
  ctx.beginPath();
  ctx.moveTo(0, -34); ctx.lineTo(30, -8); ctx.lineTo(22, 30); ctx.lineTo(-22, 30); ctx.lineTo(-30, -8);
  ctx.closePath();
  ctx.fillStyle = body; ctx.fill();
  ctx.strokeStyle = '#12171c'; ctx.lineWidth = 3; ctx.stroke();
  // red sensor eye — the thing you aim at
  const eye = ctx.createRadialGradient(0, 2, 1, 0, 2, 15);
  eye.addColorStop(0, '#ffd2c8'); eye.addColorStop(0.4, '#ff3b30'); eye.addColorStop(1, '#7d0d08');
  ctx.fillStyle = eye;
  ctx.beginPath(); ctx.arc(0, 2, 12, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#ffb347';
  ctx.fillRect(-20, 20, 40, 5);
  ctx.restore();

  // target box: green searching, amber closing, red LOCK
  const locked = g.jet && g.jet.lockId === d.id && g.jet.lockT >= 1;
  const locking = g.jet && g.jet.lockId === d.id;
  const box = Math.max(30, 118 * s);
  ctx.strokeStyle = locked ? RED : locking ? AMBER : GREEN;
  ctx.lineWidth = locked ? 3.4 : 2.4;
  const c = box / 2, k = box * 0.3;
  ctx.beginPath();
  for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    ctx.moveTo(p.x + sx * c - sx * k, p.y + sy * c);
    ctx.lineTo(p.x + sx * c, p.y + sy * c);
    ctx.lineTo(p.x + sx * c, p.y + sy * c - sy * k);
  }
  ctx.stroke();
  ctx.font = 'bold 16px ui-monospace, monospace';
  ctx.textAlign = 'left';
  ctx.fillStyle = locked ? RED : GREEN;
  const range = Math.round(d.dist * 3.2);
  const label = locked ? `LOCK ${range}` : `DRONE ${range}`;
  // keep the label inside the frame: flip to the left of the box near the edge
  if (p.x + c + 118 > 1280) {
    ctx.textAlign = 'right';
    ctx.fillText(label, p.x - c - 7, p.y - c + 14);
    ctx.textAlign = 'left';
  } else {
    ctx.fillText(label, p.x + c + 7, p.y - c + 14);
  }
  if (locking && !locked) {
    ctx.strokeStyle = AMBER; ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y, c + 9, -1.57, -1.57 + clamp(g.jet.lockT, 0, 1) * 6.29);
    ctx.stroke();
  }
  return p;
}

export function drawMissiles(ctx, g) {
  for (const m of g.missiles) {
    // thick white contrail, the spectacular line across the frame
    ctx.lineCap = 'round';
    for (let i = 1; i < m.trail.length; i++) {
      const a = m.trail[i - 1], b = m.trail[i];
      ctx.strokeStyle = `rgba(245,248,250,${0.16 + (i / m.trail.length) * 0.8})`;
      ctx.lineWidth = 3 + (i / m.trail.length) * 13;
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    }
    ctx.save();
    ctx.translate(m.x, m.y);
    ctx.rotate(m.angle);
    ctx.scale(1.65, 1.65); // missile body must read at thumbnail size, not just its trail
    const flame = ctx.createLinearGradient(-26, 0, 4, 0);
    flame.addColorStop(0, 'rgba(255,90,20,0)');
    flame.addColorStop(1, 'rgba(255,190,80,0.98)');
    ctx.fillStyle = flame;
    ctx.beginPath(); ctx.moveTo(-30, 0); ctx.lineTo(-4, -6); ctx.lineTo(-4, 6); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#eef3f6';
    ctx.beginPath(); ctx.ellipse(4, 0, 17, 5.5, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#c73e1d';
    ctx.beginPath(); ctx.moveTo(20, 0); ctx.lineTo(10, -5); ctx.lineTo(10, 5); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#39424b';
    ctx.beginPath();
    ctx.moveTo(-10, 0); ctx.lineTo(-19, -11); ctx.lineTo(-15, 0); ctx.lineTo(-19, 11);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }
}

export function drawTracers(ctx, g) {
  ctx.lineCap = 'round';
  for (const t of g.tracers) {
    ctx.strokeStyle = t.hostile ? 'rgba(255,90,70,0.95)' : 'rgba(255,230,150,0.95)';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(t.x, t.y);
    ctx.lineTo(t.x - t.vx * 0.035, t.y - t.vy * 0.035);
    ctx.stroke();
  }
}

export function explode(g, x, y, big = false) {
  const n = big ? 64 : 38;
  for (let i = 0; i < n; i++) {
    const a = g.rng() * 6.29;
    const v = 40 + g.rng() * (big ? 340 : 230);
    g.particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 30,
      life: 0.5 + g.rng() * 0.9, t: 0,
      r: 3 + g.rng() * (big ? 13 : 8),
      kind: g.rng() < 0.55 ? 'fire' : 'smoke',
    });
  }
  g.flash = Math.max(g.flash, big ? 0.5 : 0.32);
  g.shake = Math.max(g.shake, big ? 13 : 7);
}

export function drawParticles(ctx, g) {
  for (const p of g.particles) {
    const k = 1 - p.t / p.life;
    if (p.kind === 'fire') {
      const grad = ctx.createRadialGradient(p.x, p.y, 1, p.x, p.y, p.r * (1.6 - k * 0.6));
      grad.addColorStop(0, `rgba(255,240,200,${0.95 * k})`);
      grad.addColorStop(0.45, `rgba(255,140,40,${0.85 * k})`);
      grad.addColorStop(1, 'rgba(200,50,10,0)');
      ctx.fillStyle = grad;
    } else {
      ctx.fillStyle = `rgba(52,48,46,${0.4 * k})`;
    }
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (1.7 - k * 0.7), 0, 6.29); ctx.fill();
  }
  // afterburner sparks streaming past the camera
  if (g.screen === 'fly' && g.jet) {
    ctx.fillStyle = 'rgba(255,190,110,0.8)';
    for (let i = 0; i < 22; i++) {
      const p = ((g.time * 1.7 + i / 22) % 1);
      const side = i % 2 ? 1 : -1;
      const x = 640 + g.jet.x * 90 + side * (36 + p * 120) + Math.sin(i * 9) * 8;
      const y = 640 + p * 190;
      ctx.fillRect(x, y, 3, 3 + p * 9);
    }
  }
}

export function drawPopups(ctx, g) {
  ctx.textAlign = 'center';
  for (const p of g.popups) {
    ctx.font = 'bold 27px ui-monospace, monospace';
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillText(p.text, p.x + 2, p.y + 2);
    ctx.fillStyle = p.color || '#ffe9a3';
    ctx.fillText(p.text, p.x, p.y);
  }
}
