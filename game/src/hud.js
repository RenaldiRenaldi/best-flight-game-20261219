// Green thin-line HUD in the chase-view canon: SPD left, ALT right, compass top,
// radar lower-left, weapons + DMG lower-right, big red FIRE + throttle on the right.
import { W, H, GREEN, GREEN_DIM, AMBER, RED, SORTIES, clamp, pad } from './config.js';
import { damagePct } from './career.js';
import { drawSilhouette } from './jet.js';

export const FIRE_BTN = { x: 1172, y: 648, r: 60 };
export const THROTTLE = { x: 1214, y: 300, h: 240 };
export const PUSH_BTN = { x: 430, y: 168, w: 190, h: 56 };
export const DIVERT_BTN = { x: 660, y: 168, w: 190, h: 56 };

function text(ctx, str, x, y, size = 20, color = GREEN, align = 'left', bold = true) {
  ctx.font = `${bold ? 'bold ' : ''}${size}px ui-monospace, monospace`;
  ctx.textAlign = align;
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillText(str, x + 2, y + 2);
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

export function drawCompass(ctx, g) {
  const hdg = g.jet.hdg;
  ctx.fillStyle = 'rgba(6,18,12,0.45)';
  ctx.fillRect(W / 2 - 230, 14, 460, 44);
  ctx.strokeStyle = GREEN_DIM; ctx.lineWidth = 1.6;
  ctx.strokeRect(W / 2 - 230, 14, 460, 44);
  const dirs = ['N', '03', '06', 'E', '12', '15', 'S', '21', '24', 'W', '30', '33'];
  for (let i = -6; i <= 6; i++) {
    const deg = Math.round(hdg / 10) * 10 + i * 10;
    const x = W / 2 + (deg - hdg) * 4.4;
    if (x < W / 2 - 222 || x > W / 2 + 222) continue;
    const norm = ((deg % 360) + 360) % 360;
    ctx.strokeStyle = GREEN;
    ctx.beginPath(); ctx.moveTo(x, 44); ctx.lineTo(x, norm % 30 === 0 ? 30 : 38); ctx.stroke();
    if (norm % 30 === 0) text(ctx, dirs[norm / 30], x, 28, 17, GREEN, 'center');
  }
  ctx.fillStyle = AMBER;
  ctx.beginPath();
  ctx.moveTo(W / 2 - 8, 60); ctx.lineTo(W / 2 + 8, 60); ctx.lineTo(W / 2, 70);
  ctx.closePath(); ctx.fill();
  text(ctx, `HDG ${pad(hdg, 3)}`, W / 2, 92, 19, GREEN, 'center');
}

export function drawHud(ctx, g) {
  const j = g.jet;
  const s = SORTIES[g.sortieIdx];
  drawCompass(ctx, g);

  // top-left mission block
  text(ctx, `SORTIE ${s.n}/6 · ${s.name}`, 26, 40, 21);
  text(ctx, `SCORE ${pad(g.score, 6)}`, 26, 68, 21);
  text(ctx, `KILLS ${g.sortieKills}/${s.quota + (g.decision === 'push' ? 2 : 0)}  VESKAR ${Math.round(g.veskar)}%`, 26, 96, 19, g.veskar < 35 ? RED : GREEN);
  if (g.decision === 'push') text(ctx, 'PUSH ×2 SCORE', 26, 124, 19, AMBER);

  // SPD left, ALT right, pitch ladder centre
  text(ctx, 'SPD', 252, 330, 19, GREEN, 'center');
  ctx.strokeStyle = GREEN; ctx.lineWidth = 2;
  ctx.strokeRect(206, 342, 92, 40);
  ctx.beginPath(); ctx.moveTo(298, 342); ctx.lineTo(316, 362); ctx.lineTo(298, 382); ctx.stroke();
  text(ctx, `${Math.round(j.speed)}`, 252, 371, 28, GREEN, 'center');
  text(ctx, 'ALT', 1028, 330, 19, GREEN, 'center');
  ctx.strokeRect(982, 342, 92, 40);
  ctx.beginPath(); ctx.moveTo(982, 342); ctx.lineTo(964, 362); ctx.lineTo(982, 382); ctx.stroke();
  text(ctx, `${Math.round(j.alt)}`, 1028, 371, 28, GREEN, 'center');

  const cx = W / 2 + j.x * 40, cy = 360 - j.y * 30;
  ctx.strokeStyle = GREEN_DIM; ctx.lineWidth = 2;
  for (const off of [-64, -32, 32, 64]) {
    const wdt = off % 64 === 0 ? 74 : 46;
    ctx.beginPath();
    ctx.moveTo(cx - wdt, cy + off); ctx.lineTo(cx - 18, cy + off);
    ctx.moveTo(cx + 18, cy + off); ctx.lineTo(cx + wdt, cy + off);
    ctx.stroke();
  }
  // velocity vector + gun reticle
  ctx.strokeStyle = GREEN; ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.arc(cx, cy, 17, 0, 6.29); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx - 34, cy); ctx.lineTo(cx - 17, cy);
  ctx.moveTo(cx + 17, cy); ctx.lineTo(cx + 34, cy);
  ctx.moveTo(cx, cy - 30); ctx.lineTo(cx, cy - 17);
  ctx.stroke();

  drawRadar(ctx, g);
  drawWeapons(ctx, g);
  drawFireAndThrottle(ctx, g);

  // fuel bar, bottom centre-left
  const fuelK = clamp(j.fuel / g.stats.fuelCap, 0, 1);
  text(ctx, `FUEL ${Math.round(fuelK * 100)}%`, 330, 748, 18, fuelK < 0.22 ? RED : GREEN);
  ctx.strokeStyle = GREEN_DIM; ctx.strokeRect(330, 758, 220, 13);
  ctx.fillStyle = fuelK < 0.22 ? RED : GREEN;
  ctx.fillRect(332, 760, 216 * fuelK, 9);

  // controls strip
  ctx.fillStyle = 'rgba(5,10,8,0.55)';
  ctx.fillRect(318, 774, 560, 22);
  text(ctx, 'ARROWS/WASD steer · SPACE fire · SHIFT throttle · V cockpit · P pause · R restart', 598, 790, 14.5, 'rgba(200,255,215,0.92)', 'center', false);

  if (g.messageT > 0 && g.message) {
    ctx.fillStyle = 'rgba(6,14,10,0.62)';
    ctx.fillRect(W / 2 - 330, 104, 660, 42);
    text(ctx, g.message, W / 2, 133, 24, '#eaffef', 'center');
  }
  if (damagePct(g) >= 70) {
    const blink = Math.sin(g.time * 7) > 0;
    if (blink) text(ctx, 'WARNING — AIRFRAME CRITICAL', W / 2, 210, 26, RED, 'center');
  }
}

export function drawRadar(ctx, g) {
  const x = 26, y = 548, size = 196;
  ctx.fillStyle = 'rgba(4,26,14,0.72)';
  ctx.fillRect(x, y, size, size);
  ctx.strokeStyle = GREEN; ctx.lineWidth = 2.2;
  ctx.strokeRect(x, y, size, size);
  ctx.strokeStyle = GREEN_DIM; ctx.lineWidth = 1.4;
  for (const r of [32, 64, 94]) {
    ctx.beginPath(); ctx.arc(x + size / 2, y + size / 2, r, 0, 6.29); ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(x + size / 2, y); ctx.lineTo(x + size / 2, y + size);
  ctx.moveTo(x, y + size / 2); ctx.lineTo(x + size, y + size / 2);
  ctx.stroke();
  // sweep
  const a = g.time * 1.6;
  ctx.strokeStyle = 'rgba(120,255,170,0.9)'; ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(x + size / 2, y + size / 2);
  ctx.lineTo(x + size / 2 + Math.cos(a) * 94, y + size / 2 + Math.sin(a) * 94);
  ctx.stroke();
  // ash front shading on the radar's east side
  const ashEdge = x + size * clamp(g.ashX ?? 0.72, 0.35, 1);
  ctx.fillStyle = 'rgba(120,105,95,0.4)';
  ctx.fillRect(ashEdge, y, x + size - ashEdge, size);
  // drones as red triangles, carrier as amber diamond
  for (const d of g.drones) {
    const rx = x + size / 2 + clamp(d.x, -1, 1) * 86;
    const ry = y + size / 2 - clamp(1 - d.dist / 1700, 0, 1) * 84 + d.y * 16;
    ctx.fillStyle = '#ff5a4d';
    ctx.beginPath();
    ctx.moveTo(rx, ry - 7); ctx.lineTo(rx + 6, ry + 6); ctx.lineTo(rx - 6, ry + 6);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = AMBER;
  ctx.save();
  ctx.translate(x + size / 2 - 34, y + size - 26);
  ctx.rotate(0.78);
  ctx.fillRect(-7, -7, 14, 14);
  ctx.restore();
  text(ctx, 'N', x + size / 2, y + 19, 15, GREEN, 'center');
  text(ctx, 'ASH', x + size - 24, y + 19, 14, '#d8c8b8', 'center');
  text(ctx, 'CV', x + size / 2 - 34, y + size - 40, 13, AMBER, 'center');
  // own jet marker
  ctx.fillStyle = '#eaffef';
  ctx.beginPath();
  ctx.moveTo(x + size / 2, y + size / 2 - 9);
  ctx.lineTo(x + size / 2 + 7, y + size / 2 + 8);
  ctx.lineTo(x + size / 2 - 7, y + size / 2 + 8);
  ctx.closePath(); ctx.fill();
}

export function drawWeapons(ctx, g) {
  const j = g.jet;
  const x = 952, y = 566;
  ctx.fillStyle = 'rgba(6,18,12,0.5)';
  ctx.fillRect(x - 14, y - 30, 168, 196);
  text(ctx, `GUN  ${j.gun}`, x, y, 21);
  text(ctx, `MSL  ${j.msl}`, x, y + 34, 23, j.msl === 0 ? RED : GREEN);
  text(ctx, `DMG  ${damagePct(g)}%`, x, y + 68, 23, damagePct(g) > 55 ? RED : GREEN);
  text(ctx, `WING ${Math.round(g.parts.wing)}%`, x, y + 98, 16, g.parts.wing > 55 ? RED : GREEN_DIM);
  text(ctx, `ENG  ${Math.round(g.parts.engine)}%`, x, y + 120, 16, g.parts.engine > 55 ? RED : GREEN_DIM);
  text(ctx, `RDR  ${Math.round(g.parts.radar)}%`, x, y + 142, 16, g.parts.radar > 55 ? RED : GREEN_DIM);
  drawSilhouette(ctx, x + 128, y + 92, 0.78, g.parts);
}

export function drawFireAndThrottle(ctx, g) {
  // throttle slider, right edge
  const t = THROTTLE;
  ctx.fillStyle = 'rgba(8,14,18,0.62)';
  ctx.fillRect(t.x - 26, t.y - 44, 58, t.h + 92);
  text(ctx, 'THR', t.x + 3, t.y - 18, 17, '#dfe9ef', 'center');
  ctx.strokeStyle = '#8fa3b0'; ctx.lineWidth = 3;
  ctx.strokeRect(t.x - 8, t.y, 22, t.h);
  const fillH = t.h * g.jet.throttle;
  const grad = ctx.createLinearGradient(0, t.y + t.h, 0, t.y);
  grad.addColorStop(0, '#2e7d4f'); grad.addColorStop(0.7, '#ffb347'); grad.addColorStop(1, '#ff4545');
  ctx.fillStyle = grad;
  ctx.fillRect(t.x - 6, t.y + t.h - fillH, 18, fillH);
  ctx.fillStyle = '#f2f5f7';
  ctx.fillRect(t.x - 15, t.y + t.h - fillH - 7, 36, 14);
  text(ctx, `${Math.round(g.jet.throttle * 100)}%`, t.x + 3, t.y + t.h + 34, 17, '#dfe9ef', 'center');

  // big red FIRE button
  const f = FIRE_BTN;
  const locked = g.jet.lockT >= 1 && g.jet.lockId > 0;
  const pulse = locked ? 1 + Math.sin(g.time * 10) * 0.045 : 1;
  ctx.save();
  ctx.translate(f.x, f.y);
  ctx.scale(pulse, pulse);
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.beginPath(); ctx.arc(4, 7, f.r, 0, 6.29); ctx.fill();
  const btn = ctx.createRadialGradient(-18, -20, 8, 0, 0, f.r);
  btn.addColorStop(0, locked ? '#ff8a70' : '#e85a4a');
  btn.addColorStop(0.65, '#c72e22');
  btn.addColorStop(1, '#7d140d');
  ctx.fillStyle = btn;
  ctx.beginPath(); ctx.arc(0, 0, f.r, 0, 6.29); ctx.fill();
  ctx.strokeStyle = '#ffd9d2'; ctx.lineWidth = 3.4; ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(0, 0, f.r - 10, 0, 6.29); ctx.stroke();
  text(ctx, 'FIRE', 0, 4, 30, '#ffffff', 'center');
  text(ctx, locked ? 'MSL LOCK' : 'GUN', 0, 30, 16, '#ffe2dc', 'center');
  ctx.restore();

  // view + mute chips, top right
  chip(ctx, 1052, 16, 96, 36, g.cockpit ? 'CHASE' : 'COCKPIT');
  chip(ctx, 1160, 16, 96, 36, g.muted ? 'UNMUTE' : 'MUTE');
}

export function chip(ctx, x, y, w, h, label) {
  ctx.fillStyle = 'rgba(8,16,20,0.72)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = GREEN_DIM; ctx.lineWidth = 1.8;
  ctx.strokeRect(x, y, w, h);
  text(ctx, label, x + w / 2, y + h / 2 + 6, 16, '#d9ffe4', 'center');
}

export function drawDecisionBanner(ctx, g) {
  const s = SORTIES[g.sortieIdx];
  ctx.fillStyle = 'rgba(30,10,6,0.78)';
  ctx.fillRect(W / 2 - 430, 100, 860, 58);
  ctx.strokeStyle = AMBER; ctx.lineWidth = 2.6;
  ctx.strokeRect(W / 2 - 430, 100, 860, 58);
  const blink = Math.sin(g.time * 6) > -0.4;
  text(ctx, `ASH FRONT 0${s.front} CLOSING — PUSH OR DIVERT?`, W / 2, 139, 31, blink ? '#ffd9a0' : AMBER, 'center');
  // PUSH button
  ctx.fillStyle = '#b33a12';
  ctx.fillRect(PUSH_BTN.x, PUSH_BTN.y, PUSH_BTN.w, PUSH_BTN.h);
  ctx.strokeStyle = '#ffd9a0'; ctx.lineWidth = 3;
  ctx.strokeRect(PUSH_BTN.x, PUSH_BTN.y, PUSH_BTN.w, PUSH_BTN.h);
  text(ctx, 'PUSH ×2', PUSH_BTN.x + PUSH_BTN.w / 2, PUSH_BTN.y + 37, 27, '#ffffff', 'center');
  // DIVERT button
  ctx.fillStyle = '#14532d';
  ctx.fillRect(DIVERT_BTN.x, DIVERT_BTN.y, DIVERT_BTN.w, DIVERT_BTN.h);
  ctx.strokeStyle = GREEN;
  ctx.strokeRect(DIVERT_BTN.x, DIVERT_BTN.y, DIVERT_BTN.w, DIVERT_BTN.h);
  text(ctx, 'DIVERT', DIVERT_BTN.x + DIVERT_BTN.w / 2, DIVERT_BTN.y + 37, 27, '#ffffff', 'center');
  // Dark pills behind the sub-labels: white cloud/terrain must never swallow them.
  ctx.fillStyle = 'rgba(10,8,6,0.78)';
  ctx.fillRect(PUSH_BTN.x - 24, PUSH_BTN.y + 60, PUSH_BTN.w + 48, 26);
  ctx.fillRect(DIVERT_BTN.x - 24, DIVERT_BTN.y + 60, DIVERT_BTN.w + 48, 26);
  text(ctx, '×2 · ash damage ticks', PUSH_BTN.x + PUSH_BTN.w / 2, PUSH_BTN.y + 78, 14.5, '#ffe2c8', 'center');
  text(ctx, 'safe carrier landing', DIVERT_BTN.x + DIVERT_BTN.w / 2, DIVERT_BTN.y + 78, 14.5, '#d9ffe4', 'center');
}
export { text as hudText };
