// Veskar Reach from the chase camera: sea, black-sand coast, smoking volcanic cones,
// cloud deck and the ash wall that swallows the horizon. All vector, all original.
import { W, H, clamp, lerp, makeRng } from './config.js';

const cloudRng = makeRng(99);
export const CLOUDS = Array.from({ length: 26 }, () => ({
  x: cloudRng(), y: 0.18 + cloudRng() * 0.5, s: 0.5 + cloudRng() * 1.4, v: 0.004 + cloudRng() * 0.01,
}));
const ashRng = makeRng(1234);
export const ASH_PUFFS = Array.from({ length: 90 }, () => ({
  x: ashRng(), y: ashRng(), r: 40 + ashRng() * 150, tone: ashRng(),
}));
const scrubRng = makeRng(31);
export const SCRUB = Array.from({ length: 130 }, () => ({ x: scrubRng(), y: scrubRng(), r: 2 + scrubRng() * 5 }));
const emberRng = makeRng(77);
export const EMBERS = Array.from({ length: 46 }, () => ({ x: emberRng(), y: emberRng() }));
const streakRng = makeRng(555);
export const STREAKS = Array.from({ length: 70 }, () => ({
  x: streakRng(), y: streakRng(), len: 20 + streakRng() * 70, v: 0.4 + streakRng(),
}));

export function drawSky(ctx, g) {
  const horizon = H * 0.52 - (g.jet ? g.jet.pitch * 60 : 0);
  const sky = ctx.createLinearGradient(0, 0, 0, horizon + 80);
  sky.addColorStop(0, '#173a63');
  sky.addColorStop(0.45, '#2d6396');
  sky.addColorStop(0.8, '#7fa8c4');
  sky.addColorStop(1, '#c8b490');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, horizon + 2);
  // low sun glow, left of the ash
  const sun = ctx.createRadialGradient(W * 0.24, horizon - 150, 10, W * 0.24, horizon - 150, 320);
  sun.addColorStop(0, 'rgba(255,214,150,0.85)');
  sun.addColorStop(0.25, 'rgba(255,180,110,0.35)');
  sun.addColorStop(1, 'rgba(255,180,110,0)');
  ctx.fillStyle = sun;
  ctx.fillRect(0, 0, W, horizon);
  return horizon;
}

export function drawSea(ctx, g, horizon) {
  const sea = ctx.createLinearGradient(0, horizon, 0, H);
  sea.addColorStop(0, '#5d7d8c');
  sea.addColorStop(0.25, '#2e5a74');
  sea.addColorStop(1, '#123a52');
  ctx.fillStyle = sea;
  ctx.fillRect(0, horizon, W, H - horizon);
  // moving wave glints, perspective rows
  ctx.strokeStyle = 'rgba(220,240,255,0.28)';
  ctx.lineWidth = 1.6;
  const t = g.time * 0.55;
  for (let row = 0; row < 15; row++) {
    const p = row / 15;
    const y = horizon + 8 + p * p * (H - horizon - 10);
    const drift = ((t + row * 0.37) % 1) * 90;
    ctx.beginPath();
    for (let x = -90; x < W + 90; x += 90) {
      const xx = x + drift + Math.sin(row * 7 + x) * 8;
      ctx.moveTo(xx, y);
      ctx.lineTo(xx + 26 + p * 60, y);
    }
    ctx.stroke();
  }
}

function volcano(ctx, cx, baseY, w, h, smoke, t, seed) {
  // cone with shaded faces
  const peakY = baseY - h;
  ctx.beginPath();
  ctx.moveTo(cx - w / 2, baseY);
  ctx.lineTo(cx - w * 0.09, peakY);
  ctx.lineTo(cx + w * 0.09, peakY);
  ctx.lineTo(cx + w / 2, baseY);
  ctx.closePath();
  const grad = ctx.createLinearGradient(cx - w / 2, 0, cx + w / 2, 0);
  grad.addColorStop(0, '#4a4238');
  grad.addColorStop(0.5, '#6b5d4c');
  grad.addColorStop(1, '#2e2a26');
  ctx.fillStyle = grad;
  ctx.fill();
  // lava streaks
  ctx.strokeStyle = 'rgba(255,110,40,0.9)';
  ctx.lineWidth = Math.max(2, w * 0.012);
  for (let i = 0; i < 3; i++) {
    const off = (i - 1) * w * 0.07;
    ctx.beginPath();
    ctx.moveTo(cx + off, peakY + 4);
    ctx.quadraticCurveTo(cx + off * 2.4, peakY + h * 0.45, cx + off * 3.6, baseY - h * 0.12);
    ctx.stroke();
  }
  // crater glow
  ctx.fillStyle = '#ff7a2a';
  ctx.beginPath();
  ctx.ellipse(cx, peakY + 2, w * 0.085, h * 0.03 + 3, 0, 0, 6.29);
  ctx.fill();
  // smoke plume drifting toward the ash wall
  for (let i = 0; i < 9; i++) {
    const p = i / 9;
    const sx = cx + p * w * 0.85 + Math.sin(t * 0.6 + i + seed) * 10;
    const sy = peakY - 14 - p * h * 0.75;
    const r = (14 + p * 52) * smoke;
    const puff = ctx.createRadialGradient(sx, sy, 2, sx, sy, r);
    puff.addColorStop(0, `rgba(70,66,64,${0.5 - p * 0.3})`);
    puff.addColorStop(1, 'rgba(70,66,64,0)');
    ctx.fillStyle = puff;
    ctx.beginPath(); ctx.arc(sx, sy, r, 0, 6.29); ctx.fill();
  }
}

export function drawTerrain(ctx, g, horizon) {
  const bank = g.jet ? g.jet.bank : 0;
  ctx.save();
  ctx.translate(W / 2, horizon);
  ctx.rotate(-bank * 0.16);
  ctx.translate(-W / 2, -horizon);
  // distant island chain silhouettes
  ctx.fillStyle = 'rgba(58,72,84,0.75)';
  ctx.beginPath();
  ctx.moveTo(0, horizon + 6);
  const peaks = [0.02, 0.1, 0.16, 0.26, 0.34, 0.44, 0.55, 0.66, 0.78, 0.9, 1.0];
  peaks.forEach((px, i) => {
    ctx.lineTo(px * W, horizon + 4 - (i % 2 ? 34 : 12) - Math.sin(i * 2.3) * 10);
  });
  ctx.lineTo(W, horizon + 6);
  ctx.closePath(); ctx.fill();
  // main volcanic island, left — black sand coast in front
  volcano(ctx, W * 0.2, horizon + 46, 470, 265, 1, g.time, 3);
  volcano(ctx, W * 0.47, horizon + 30, 300, 160, 0.8, g.time, 8);
  // black-sand coast band sweeping across the lower frame
  ctx.beginPath();
  ctx.moveTo(-60, H + 40);
  ctx.quadraticCurveTo(W * 0.3, horizon + 120, W * 0.62, horizon + 78);
  ctx.quadraticCurveTo(W * 0.85, horizon + 52, W + 60, horizon + 90);
  ctx.lineTo(W + 60, H + 40);
  ctx.closePath();
  const sand = ctx.createLinearGradient(0, horizon, 0, H);
  sand.addColorStop(0, '#3d3833');
  sand.addColorStop(0.4, '#24211d');
  sand.addColorStop(1, '#100e0c');
  ctx.fillStyle = sand;
  ctx.fill();
  // surf line where sea meets black sand
  ctx.strokeStyle = 'rgba(240,250,255,0.75)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-60, H - 60);
  ctx.quadraticCurveTo(W * 0.3, horizon + 122, W * 0.62, horizon + 80);
  ctx.quadraticCurveTo(W * 0.85, horizon + 54, W + 60, horizon + 92);
  ctx.stroke();
  // scrub texture dots on the coast (precomputed, same every frame)
  ctx.fillStyle = 'rgba(96,110,70,0.5)';
  for (const d of SCRUB) {
    const x = d.x * W;
    const y = horizon + 95 + d.y * (H - horizon - 110);
    ctx.beginPath(); ctx.arc(x, y, d.r, 0, 6.29); ctx.fill();
  }
  ctx.restore();
}

export function drawClouds(ctx, g, horizon) {
  for (const c of CLOUDS) {
    const x = (((c.x - g.time * c.v * 0.14) % 1.3) + 1.3) % 1.3 - 0.15;
    const y = c.y * horizon + 40;
    const s = c.s * 62;
    ctx.fillStyle = 'rgba(245,248,252,0.82)';
    for (const [ox, oy, rr] of [[0, 0, 1], [-0.8, 0.18, 0.7], [0.8, 0.15, 0.75], [0.2, -0.32, 0.62]]) {
      ctx.beginPath();
      ctx.ellipse(x * W + ox * s, y + oy * s * 0.4, s * rr, s * rr * 0.34, 0, 0, 6.29);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(140,155,175,0.35)';
    ctx.beginPath();
    ctx.ellipse(x * W, y + s * 0.22, s * 0.95, s * 0.2, 0, 0, 6.29);
    ctx.fill();
  }
}

// The twist, readable at thumbnail size: a dark ash wall eating the right horizon.
export function drawAshWall(ctx, g, horizon) {
  const close = clamp(g.ashX ?? 0.72, 0.4, 1.3); // 1.3 far, 0.45 swallowing the frame
  const edgeX = W * close;
  const density = 0.55 + (1.3 - close) * 0.55;
  // solid body right of the billowing edge
  const body = ctx.createLinearGradient(edgeX - 120, 0, W, 0);
  body.addColorStop(0, 'rgba(24,24,27,0)');
  body.addColorStop(0.3, `rgba(22,22,25,${Math.min(0.96, density + 0.18)})`);
  body.addColorStop(1, 'rgba(8,8,10,0.99)');
  ctx.fillStyle = body;
  ctx.fillRect(edgeX - 140, 0, W - edgeX + 140, H);
  // billowing puffs along the edge, orange-lit rims facing the sun
  for (const p of ASH_PUFFS) {
    const px = edgeX + (p.x - 0.25) * 460;
    const py = p.y * (H + 120) - 60 + Math.sin(g.time * 0.35 + p.x * 9) * 8;
    // Cold grey ash (not brown bubbles): small puffs, dark core, thin warm rim
    // only on the sun-facing edge so the wall reads as one swallowing front.
    const tone = 18 + p.tone * 26;
    const pr = p.r * 0.68;
    const puff = ctx.createRadialGradient(px - pr * 0.4, py - pr * 0.32, 4, px, py, pr);
    puff.addColorStop(0, `rgba(${tone + 34},${tone + 30},${tone + 28},${0.5 * density + 0.3})`);
    puff.addColorStop(0.55, `rgba(${tone},${tone},${tone + 3},${0.72 * density + 0.3})`);
    puff.addColorStop(1, 'rgba(10,10,12,0)');
    ctx.fillStyle = puff;
    ctx.beginPath(); ctx.arc(px, py, pr, 0, 6.29); ctx.fill();
  }
  // ember flecks inside the wall (precomputed positions)
  ctx.fillStyle = 'rgba(255,140,60,0.85)';
  for (const e of EMBERS) {
    ctx.fillRect(edgeX + e.x * (W - edgeX), e.y * H, 2.4, 2.4);
  }
}

export function drawAshStreaks(ctx, g, strength) {
  if (strength <= 0.02) return;
  ctx.strokeStyle = `rgba(200,190,180,${0.5 * strength})`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (const s of STREAKS) {
    const x = (((s.x - g.time * s.v * 0.55) % 1) + 1) % 1 * W;
    const y = s.y * H;
    ctx.moveTo(x, y);
    ctx.lineTo(x + s.len * strength, y + s.len * 0.16);
  }
  ctx.stroke();
  // grey-out veil when pushing through the front
  ctx.fillStyle = `rgba(88,82,78,${0.34 * strength})`;
  ctx.fillRect(0, 0, W, H);
}

export function drawCarrier(ctx, cx, cy, scale, deckAngle = 0) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(deckAngle);
  ctx.scale(scale, scale);
  // hull + wake
  ctx.fillStyle = 'rgba(235,245,250,0.5)';
  ctx.beginPath();
  ctx.moveTo(-46, 130); ctx.lineTo(46, 130); ctx.lineTo(150, 330); ctx.lineTo(-150, 330);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#39424c';
  ctx.beginPath();
  ctx.moveTo(-52, -170); ctx.lineTo(52, -170); ctx.lineTo(66, 150); ctx.lineTo(-66, 150);
  ctx.closePath(); ctx.fill();
  // angled deck
  ctx.fillStyle = '#232a31';
  ctx.beginPath();
  ctx.moveTo(-44, -168); ctx.lineTo(44, -168); ctx.lineTo(58, 148); ctx.lineTo(-58, 148);
  ctx.closePath(); ctx.fill();
  // centreline + touchdown marks
  ctx.strokeStyle = '#e8eef2'; ctx.lineWidth = 4;
  ctx.setLineDash([26, 20]);
  ctx.beginPath(); ctx.moveTo(0, -160); ctx.lineTo(0, 140); ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = '#ffd94d';
  ctx.fillRect(-40, 58, 80, 7);
  ctx.fillRect(-40, 86, 80, 7);
  // island tower
  ctx.fillStyle = '#4b565f';
  ctx.fillRect(46, -60, 30, 96);
  ctx.fillStyle = '#9fd8ff';
  ctx.fillRect(50, -52, 22, 12);
  ctx.strokeStyle = '#c8d2da'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(61, -60); ctx.lineTo(61, -112); ctx.stroke();
  // deck edge lights
  ctx.fillStyle = '#ffe9a3';
  for (let i = 0; i < 9; i++) {
    const y = -150 + i * 37;
    ctx.beginPath(); ctx.arc(-52, y, 4, 0, 6.29); ctx.fill();
    ctx.beginPath(); ctx.arc(52, y, 4, 0, 6.29); ctx.fill();
  }
  ctx.restore();
}

export function drawPapi(ctx, x, y, glide) {
  // glide -1 low .. 0 on slope .. 1 high. 2 red + 2 white = on glide slope.
  const whites = glide > 0.45 ? 4 : glide > 0.15 ? 3 : glide > -0.15 ? 2 : glide > -0.45 ? 1 : 0;
  ctx.fillStyle = 'rgba(8,12,16,0.72)';
  ctx.fillRect(x - 8, y - 8, 4 * 30 + 12, 34);
  for (let i = 0; i < 4; i++) {
    const lx = x + 12 + i * 30;
    const col = i < whites ? '#ffffff' : '#ff2e2e';
    const glow = ctx.createRadialGradient(lx, y + 9, 1, lx, y + 9, 17);
    glow.addColorStop(0, col);
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(lx, y + 9, 17, 0, 6.29); ctx.fill();
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.arc(lx, y + 9, 7, 0, 6.29); ctx.fill();
  }
  ctx.fillStyle = '#dfe9ef';
  ctx.font = 'bold 15px ui-monospace, monospace';
  ctx.textAlign = 'left';
  ctx.fillText('PAPI', x + 2, y + 44);
}

export function project(g, x, y, dist) {
  // pseudo-3D: world offset (-1..1) + distance -> screen point + scale
  const s = clamp(620 / Math.max(60, dist), 0.06, 2.4);
  const cx = W / 2 - (g.jet ? g.jet.x * 130 : 0);
  const cy = H * 0.46 - (g.jet ? g.jet.y * 90 : 0);
  return { x: cx + x * 560 * s, y: cy + y * 360 * s, s };
}
export { lerp };
