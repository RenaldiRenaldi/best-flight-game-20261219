// Every screen: title, chase flight, lit cockpit, carrier approach, sortie/refit map, debrief.
import { W, H, GREEN, GREEN_DIM, AMBER, RED, SORTIES, clamp, pad } from './config.js';
import { drawSky, drawSea, drawTerrain, drawClouds, drawAshWall, drawAshStreaks, drawCarrier, drawPapi } from './world.js';
import { drawJet, drawSilhouette } from './jet.js';
import { drawDrone, drawMissiles, drawTracers, drawParticles, drawPopups } from './drones.js';
import { drawHud, drawDecisionBanner, drawCompass, hudText, chip } from './hud.js';
import { damagePct, finalGrade } from './career.js';

export function render(ctx, g) {
  ctx.save();
  if (g.shake > 0.2) {
    ctx.translate((Math.sin(g.time * 71) * g.shake) / 2, (Math.cos(g.time * 83) * g.shake) / 2);
  }
  if (g.screen === 'title') drawTitle(ctx, g);
  else if (g.screen === 'fly') { if (g.cockpit) drawCockpit(ctx, g, false); else drawChase(ctx, g); }
  else if (g.screen === 'landing') { if (g.cockpit) drawCockpit(ctx, g, true); else drawLanding(ctx, g); }
  else if (g.screen === 'refit') drawSortieScreen(ctx, g);
  else if (g.screen === 'debrief') drawDebrief(ctx, g);
  ctx.restore();
  if (g.flash > 0.01) {
    ctx.fillStyle = `rgba(255,220,170,${g.flash * 0.55})`;
    ctx.fillRect(0, 0, W, H);
  }
  if (g.paused && g.screen !== 'title') {
    ctx.fillStyle = 'rgba(4,8,10,0.62)';
    ctx.fillRect(0, 0, W, H);
    hudText(ctx, 'PAUSED', W / 2, 380, 54, '#ffffff', 'center');
    hudText(ctx, 'P resume · R restart career · V cockpit/chase', W / 2, 430, 22, GREEN, 'center');
  }
}

function backdrop(ctx, g) {
  const horizon = drawSky(ctx, g);
  drawSea(ctx, g, horizon);
  drawTerrain(ctx, g, horizon);
  drawClouds(ctx, g, horizon);
  drawAshWall(ctx, g, horizon);
  return horizon;
}

export function drawChase(ctx, g) {
  backdrop(ctx, g);
  for (const d of g.drones) drawDrone(ctx, g, d);
  drawMissiles(ctx, g);
  drawTracers(ctx, g);
  const j = g.jet;
  drawJet(ctx, W / 2 + j.x * 90, 585 + j.y * 46, 1.02, j.bank, j.throttle, g.time, g.parts);
  drawParticles(ctx, g);
  const ashStrength = g.decision === 'push' ? 0.85 : clamp((0.78 - (g.ashX ?? 0.72)) * 1.6, 0, 0.45);
  drawAshStreaks(ctx, g, ashStrength);
  drawPopups(ctx, g);
  drawHud(ctx, g);
  if (g.decision === 'offered') drawDecisionBanner(ctx, g);
}

export function drawTitle(ctx, g) {
  g.ashX = 0.74;
  if (!g.jet) g.jet = { x: 0, y: 0, bank: -0.12, pitch: 0, speed: 642, alt: 2080, hdg: 47, throttle: 0.82, fuel: 100, msl: 8, gun: 400, lockT: 0, lockId: -1 };
  backdrop(ctx, g);
  drawJet(ctx, W / 2 - 60, 600, 1.05, -0.14, 0.86, g.time, g.parts);
  drawAshStreaks(ctx, g, 0.22);
  ctx.fillStyle = 'rgba(5,9,13,0.42)';
  ctx.fillRect(0, 0, W, 300);
  hudText(ctx, 'ASHLINE INTERCEPTOR', W / 2, 104, 72, '#ffffff', 'center');
  hudText(ctx, '6 SORTIES · 3 ASH FRONTS · 12 REFITS', W / 2, 152, 29, AMBER, 'center');
  hudText(ctx, 'Defend the volcanic chain of Veskar Reach from drone swarms', W / 2, 196, 24, '#e8f2f8', 'center');
  hudText(ctx, 'while the ash wall closes the field. Push for double score — or divert and live.', W / 2, 228, 24, '#e8f2f8', 'center');
  // start button
  ctx.fillStyle = '#b33a12';
  ctx.fillRect(W / 2 - 170, 262, 340, 68);
  ctx.strokeStyle = '#ffd9a0'; ctx.lineWidth = 3;
  ctx.strokeRect(W / 2 - 170, 262, 340, 68);
  hudText(ctx, '▶  START CAREER', W / 2, 307, 32, '#ffffff', 'center');
  ctx.fillStyle = 'rgba(5,10,8,0.66)';
  ctx.fillRect(W / 2 - 470, 700, 940, 76);
  hudText(ctx, 'ARROWS / WASD steer · mouse aims · SPACE or FIRE button shoots · SHIFT throttle', W / 2, 730, 20, GREEN, 'center');
  hudText(ctx, 'V cockpit · P pause · R restart · M mute — lock a drone, then fire the missile', W / 2, 760, 20, GREEN, 'center');
}

function gauge(ctx, x, y, r, label, value, min, max, unit) {
  ctx.fillStyle = '#10161c';
  ctx.beginPath(); ctx.arc(x, y, r, 0, 6.29); ctx.fill();
  ctx.strokeStyle = '#3d4a55'; ctx.lineWidth = 4; ctx.stroke();
  ctx.strokeStyle = 'rgba(255,200,120,0.85)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(x, y, r - 5, 0, 6.29); ctx.stroke();
  for (let i = 0; i <= 10; i++) {
    const a = Math.PI * 0.75 + (i / 10) * Math.PI * 1.5;
    ctx.strokeStyle = i >= 8 ? RED : '#cfe3ee';
    ctx.lineWidth = i % 5 === 0 ? 3.4 : 2;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * (r - 13), y + Math.sin(a) * (r - 13));
    ctx.lineTo(x + Math.cos(a) * (r - 22), y + Math.sin(a) * (r - 22));
    ctx.stroke();
  }
  const k = clamp((value - min) / (max - min), 0, 1);
  const a = Math.PI * 0.75 + k * Math.PI * 1.5;
  ctx.strokeStyle = '#ffb347'; ctx.lineWidth = 4.4; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - Math.cos(a) * 9, y - Math.sin(a) * 9);
  ctx.lineTo(x + Math.cos(a) * (r - 17), y + Math.sin(a) * (r - 17));
  ctx.stroke();
  ctx.fillStyle = '#dfe9ef';
  ctx.beginPath(); ctx.arc(x, y, 6.5, 0, 6.29); ctx.fill();
  hudText(ctx, label, x, y + r - 16, 16, '#9fd8ff', 'center');
  hudText(ctx, `${Math.round(value)}${unit}`, x, y + r + 20, 17, GREEN, 'center');
}

export function drawCockpit(ctx, g, landing) {
  const j = g.jet;
  // windshield view: carrier ahead on approach, ash wall right, volcano left
  const horizon = drawSky(ctx, g);
  drawSea(ctx, g, horizon);
  drawTerrain(ctx, g, horizon);
  drawClouds(ctx, g, horizon);
  drawAshWall(ctx, g, horizon);
  if (landing && g.landing) {
    const L = g.landing;
    drawCarrier(ctx, W / 2 + L.offsetX * 300, 470, 0.55 + (1 - L.dist) * 0.75);
    drawPapi(ctx, W / 2 + 185, 392, L.glide);
  } else {
    drawCarrier(ctx, W / 2 + 60, 452, 0.5);
    drawPapi(ctx, W / 2 + 250, 392, 0.05);
    for (const d of g.drones) drawDrone(ctx, g, d);
    drawMissiles(ctx, g);
  }
  drawAshStreaks(ctx, g, g.decision === 'push' ? 0.7 : 0.3);
  // canopy frame
  ctx.strokeStyle = '#141a20'; ctx.lineWidth = 34;
  ctx.beginPath();
  ctx.moveTo(-10, H); ctx.quadraticCurveTo(90, 180, 330, 26);
  ctx.moveTo(W + 10, H); ctx.quadraticCurveTo(W - 90, 180, W - 330, 26);
  ctx.stroke();
  ctx.fillStyle = '#141a20';
  ctx.fillRect(0, 0, W, 20);
  // glareshield + panel
  const panel = ctx.createLinearGradient(0, 470, 0, H);
  panel.addColorStop(0, '#2b333b'); panel.addColorStop(0.12, '#1a2129'); panel.addColorStop(1, '#0d1218');
  ctx.fillStyle = panel;
  ctx.beginPath();
  ctx.moveTo(0, 512);
  ctx.quadraticCurveTo(W / 2, 452, W, 512);
  ctx.lineTo(W, H); ctx.lineTo(0, H);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#46525e'; ctx.lineWidth = 3; ctx.stroke();
  // warning lights row
  const warns = [
    ['ASH', g.decision === 'push' || g.decision === 'offered', AMBER],
    ['LOCK', j.lockT >= 1, RED],
    ['FUEL', j.fuel / g.stats.fuelCap < 0.25, RED],
    ['DMG', damagePct(g) > 50, RED],
    ['GEAR', landing, GREEN],
    ['HOOK', landing, GREEN],
  ];
  warns.forEach(([label, on, col], i) => {
    const x = 428 + i * 72;
    ctx.fillStyle = on ? col : '#232b33';
    ctx.fillRect(x, 500, 62, 26);
    hudText(ctx, label, x + 31, 519, 15, on ? '#10161c' : '#5a6a76', 'center');
  });
  // six lit gauges — same numbers as the HUD
  gauge(ctx, 150, 620, 62, 'SPD', j.speed, 0, 900, '');
  gauge(ctx, 300, 620, 62, 'ALT', j.alt, 0, 4000, '');
  gauge(ctx, 450, 620, 62, 'HDG', j.hdg, 0, 360, '°');
  gauge(ctx, 600, 620, 62, 'FUEL', (j.fuel / g.stats.fuelCap) * 100, 0, 100, '%');
  gauge(ctx, 750, 620, 62, 'EGT', 420 + j.throttle * 480, 0, 1000, '°');
  gauge(ctx, 900, 620, 62, 'DMG', damagePct(g), 0, 100, '%');
  hudText(ctx, `SPD ${Math.round(j.speed)} · ALT ${Math.round(j.alt)} · HDG ${pad(j.hdg, 3)}`, 428, 738, 20, GREEN, 'center');
  // MFD radar + Veskar map, right of panel
  drawMfd(ctx, g, 1010, 548, 224, 196);
  // stick + throttle quadrant silhouettes
  ctx.strokeStyle = '#0a0e12'; ctx.lineWidth = 17; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(640, 800); ctx.lineTo(640 + j.bank * 60, 712); ctx.stroke();
  ctx.fillStyle = '#0a0e12';
  ctx.beginPath(); ctx.ellipse(640 + j.bank * 60, 706, 21, 15, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#39424b';
  ctx.fillRect(70, 716, 150, 26);
  ctx.fillStyle = '#e8641e';
  ctx.fillRect(70 + j.throttle * 118, 706, 24, 44);
  hudText(ctx, 'THROTTLE', 145, 768, 15, '#9fb2bf', 'center');
  drawCompass(ctx, g);
  ctx.fillStyle = 'rgba(6,14,10,0.62)';
  ctx.fillRect(W / 2 - 400, 104, 800, 38);
  hudText(ctx, landing ? 'CARRIER APPROACH — line up, PAPI 2 red 2 white, SPACE to trap' : 'COCKPIT — V for chase view · SPACE fire', W / 2, 130, 20, '#eaffef', 'center');
  chip(ctx, 1052, 16, 96, 36, 'CHASE');
  chip(ctx, 1160, 16, 96, 36, g.muted ? 'UNMUTE' : 'MUTE');
  if (g.decision === 'offered') drawDecisionBanner(ctx, g);
}

function drawMfd(ctx, g, x, y, w, h) {
  ctx.fillStyle = '#04140a';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = GREEN; ctx.lineWidth = 2.4;
  ctx.strokeRect(x, y, w, h);
  hudText(ctx, 'VESKAR MFD', x + w / 2, y + 24, 16, GREEN, 'center');
  // island chain blobs
  ctx.fillStyle = 'rgba(93,255,143,0.28)';
  const islands = [[0.2, 0.72, 26], [0.36, 0.58, 34], [0.52, 0.46, 28], [0.66, 0.34, 22], [0.8, 0.24, 17]];
  for (const [ix, iy, r] of islands) {
    ctx.beginPath(); ctx.ellipse(x + ix * w, y + iy * h, r, r * 0.55, -0.5, 0, 6.29); ctx.fill();
  }
  // ash front line
  ctx.fillStyle = 'rgba(190,160,140,0.5)';
  ctx.beginPath();
  ctx.moveTo(x + w * clamp(g.ashX ?? 0.72, 0.3, 1), y + 34);
  ctx.lineTo(x + w, y + 34); ctx.lineTo(x + w, y + h); ctx.lineTo(x + w * 0.62, y + h);
  ctx.closePath(); ctx.fill();
  hudText(ctx, 'ASH', x + w - 30, y + 56, 15, '#ffd9a0', 'center');
  for (const d of g.drones) {
    ctx.fillStyle = '#ff5a4d';
    ctx.beginPath();
    ctx.arc(x + w / 2 + clamp(d.x, -1, 1) * 82, y + h * 0.62 - clamp(1 - d.dist / 1700, 0, 1) * 70, 5, 0, 6.29);
    ctx.fill();
  }
  ctx.fillStyle = '#eaffef';
  ctx.beginPath();
  ctx.moveTo(x + w / 2, y + h * 0.66 - 9);
  ctx.lineTo(x + w / 2 + 7, y + h * 0.66 + 8);
  ctx.lineTo(x + w / 2 - 7, y + h * 0.66 + 8);
  ctx.closePath(); ctx.fill();
  hudText(ctx, `MSL ${g.jet.msl} · DMG ${damagePct(g)}%`, x + w / 2, y + h - 12, 16, GREEN, 'center');
}

export function drawLanding(ctx, g) {
  const L = g.landing;
  const horizon = drawSky(ctx, g);
  drawSea(ctx, g, horizon);
  drawTerrain(ctx, g, horizon);
  drawClouds(ctx, g, horizon);
  drawAshWall(ctx, g, horizon);
  drawCarrier(ctx, W / 2 + L.offsetX * 340, 430 + (1 - L.dist) * 130, 0.5 + (1 - L.dist) * 1.05, L.offsetX * 0.05);
  drawPapi(ctx, W / 2 + 300, 400, L.glide);
  const j = g.jet;
  drawJet(ctx, W / 2 + j.x * 90, 600, 0.92, j.bank, j.throttle, g.time, g.parts);
  drawAshStreaks(ctx, g, 0.25);
  drawHud(ctx, g);
  ctx.fillStyle = 'rgba(6,14,10,0.66)';
  ctx.fillRect(W / 2 - 420, 104, 840, 46);
  hudText(ctx, `CARRIER APPROACH — centre the deck, PAPI 2 red 2 white, SPD ~${L.targetSpeed}`, W / 2, 135, 23, '#eaffef', 'center');
  hudText(ctx, `GLIDE ${L.glide > 0.15 ? 'HIGH' : L.glide < -0.15 ? 'LOW' : 'ON SLOPE'} · LINE-UP ${Math.abs(L.offsetX) < 0.14 ? 'CENTRED' : L.offsetX > 0 ? 'LEFT' : 'RIGHT'}`, W / 2, 176, 21, AMBER, 'center');
}

const NODE_POS = [[0.16, 0.78], [0.3, 0.62], [0.44, 0.5], [0.58, 0.4], [0.71, 0.3], [0.84, 0.2]];

export function drawSortieScreen(ctx, g) {
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#0d1620'); bg.addColorStop(1, '#131a16');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
  const next = SORTIES[Math.min(g.sortieIdx, 5)];
  hudText(ctx, `VESKAR REACH — SORTIE ${next.n} NEXT: ${next.name}`, 40, 52, 32, '#ffffff');
  hudText(ctx, `SCORE ${pad(g.score, 6)} · KILLS ${g.kills} · VESKAR ${Math.round(g.veskar)}% · DMG ${damagePct(g)}%`, 40, 86, 20, GREEN);
  if (g.medals.length) hudText(ctx, `MEDALS: ${g.medals.join(' · ')}`, 40, 114, 18, AMBER);
  else hudText(ctx, 'MEDALS: none yet — push fronts, trap S landings, keep Veskar whole', 40, 114, 18, 'rgba(220,235,240,0.75)');

  // map panel
  const mx = 40, my = 132, mw = 760, mh = 372;
  const sea = ctx.createLinearGradient(0, my, 0, my + mh);
  sea.addColorStop(0, '#1d4258'); sea.addColorStop(1, '#0f2a3d');
  ctx.fillStyle = sea; ctx.fillRect(mx, my, mw, mh);
  ctx.strokeStyle = GREEN_DIM; ctx.lineWidth = 2; ctx.strokeRect(mx, my, mw, mh);
  // islands under the nodes
  NODE_POS.forEach(([nx, ny], i) => {
    const x = mx + nx * mw, y = my + ny * mh;
    ctx.fillStyle = '#3a342c';
    ctx.beginPath(); ctx.ellipse(x, y + 14, 74, 30, -0.35, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#574c3e';
    ctx.beginPath();
    ctx.moveTo(x - 44, y + 16); ctx.lineTo(x - 6, y - 46); ctx.lineTo(x + 8, y - 46); ctx.lineTo(x + 46, y + 16);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ff7a2a';
    ctx.beginPath(); ctx.ellipse(x + 1, y - 45, 8, 3.4, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = 'rgba(90,84,80,0.55)';
    ctx.beginPath(); ctx.arc(x + 26, y - 66, 17, 0, 6.29); ctx.fill();
    ctx.beginPath(); ctx.arc(x + 48, y - 80, 23, 0, 6.29); ctx.fill();
    void i;
  });
  // ash front swallowing the eastern nodes
  const frontK = 0.92 - g.sortieIdx * 0.09;
  ctx.fillStyle = 'rgba(30,27,26,0.82)';
  ctx.beginPath();
  ctx.moveTo(mx + mw * frontK, my);
  for (let i = 0; i <= 8; i++) {
    ctx.quadraticCurveTo(mx + mw * (frontK - 0.05 + Math.sin(i * 2.1) * 0.03), my + (mh / 8) * (i + 0.5), mx + mw * frontK, my + (mh / 8) * (i + 1));
  }
  ctx.lineTo(mx + mw, my + mh); ctx.lineTo(mx + mw, my);
  ctx.closePath(); ctx.fill();
  hudText(ctx, `ASH FRONT 0${next.front}`, mx + mw - 96, my + 34, 19, '#ffd9a0', 'center');
  // route + nodes
  ctx.strokeStyle = 'rgba(255,233,163,0.85)'; ctx.lineWidth = 3; ctx.setLineDash([9, 8]);
  ctx.beginPath();
  NODE_POS.forEach(([nx, ny], i) => {
    const x = mx + nx * mw, y = my + ny * mh;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  });
  ctx.stroke(); ctx.setLineDash([]);
  NODE_POS.forEach(([nx, ny], i) => {
    const x = mx + nx * mw, y = my + ny * mh;
    const done = i < g.sortieIdx;
    const current = i === g.sortieIdx;
    ctx.fillStyle = done ? '#2e7d4f' : current ? '#e8641e' : '#22303c';
    ctx.beginPath(); ctx.arc(x, y, current ? 27 : 22, 0, 6.29); ctx.fill();
    ctx.strokeStyle = current ? '#ffd9a0' : GREEN_DIM; ctx.lineWidth = current ? 3.4 : 2; ctx.stroke();
    hudText(ctx, done ? '✓' : `${i + 1}`, x, y + 8, 23, '#ffffff', 'center');
    hudText(ctx, SORTIES[i].place, x, y + 52, 15.5, '#dfe9ef', 'center');
    if (g.history[i]) hudText(ctx, `LAND ${g.history[i].landing}`, x, y - 36, 15, AMBER, 'center');
  });
  hudText(ctx, 'CV ASHLINE', mx + 16, my + 30, 16, AMBER, 'left');

  // damage panel, right
  const dx = 832, dy = 132;
  ctx.fillStyle = 'rgba(10,16,20,0.85)';
  ctx.fillRect(dx, dy, 408, 372);
  ctx.strokeStyle = GREEN_DIM; ctx.strokeRect(dx, dy, 408, 372);
  hudText(ctx, 'AIRFRAME — PER-PART DAMAGE', dx + 204, dy + 36, 20, '#ffffff', 'center');
  drawSilhouette(ctx, dx + 110, dy + 168, 1.55, g.parts);
  const rows = [['WING', g.parts.wing], ['ENGINE', g.parts.engine], ['RADAR', g.parts.radar]];
  rows.forEach(([label, v], i) => {
    const y = dy + 96 + i * 58;
    hudText(ctx, `${label} ${Math.round(v)}%`, dx + 196, y, 19, v > 55 ? RED : GREEN);
    ctx.strokeStyle = GREEN_DIM; ctx.strokeRect(dx + 196, y + 10, 182, 14);
    ctx.fillStyle = v > 55 ? RED : v > 32 ? AMBER : GREEN;
    ctx.fillRect(dx + 198, y + 12, 178 * clamp(v / 100, 0, 1), 10);
  });
  hudText(ctx, `REFITS FITTED: ${g.refitsTaken.length}/12`, dx + 204, dy + 300, 18, AMBER, 'center');
  hudText(ctx, g.refitsTaken.length ? g.refitsTaken.join(' · ').toUpperCase() : 'none yet', dx + 204, dy + 328, 15, 'rgba(220,235,240,0.8)', 'center');

  // three refit cards
  hudText(ctx, 'CHOOSE 1 REFIT — click a card or press 1 / 2 / 3', 40, 548, 22, '#ffffff');
  g.offers.forEach((r, i) => {
    const x = 40 + i * 408, y = 566, w = 384, h = 168;
    const card = ctx.createLinearGradient(0, y, 0, y + h);
    card.addColorStop(0, '#1c2833'); card.addColorStop(1, '#101820');
    ctx.fillStyle = card; ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = i === 0 ? AMBER : GREEN_DIM; ctx.lineWidth = i === 0 ? 3.2 : 2;
    ctx.strokeRect(x, y, w, h);
    ctx.fillStyle = '#e8641e';
    ctx.fillRect(x + 18, y + 18, 74, 44);
    hudText(ctx, r.icon, x + 55, y + 48, 21, '#ffffff', 'center');
    hudText(ctx, `${i + 1}. ${r.name}`, x + 108, y + 48, 23, '#ffffff');
    hudText(ctx, r.desc, x + 20, y + 104, 20, GREEN);
    hudText(ctx, 'fits before the next sortie', x + 20, y + 136, 16, 'rgba(220,235,240,0.7)');
  });
  hudText(ctx, `Next: ${next.quota} kills over ${next.place} · ash density ${Math.round(next.ash * 100)}% · front 0${next.front} of 3`, 40, 772, 19, AMBER);
}

export function drawDebrief(ctx, g) {
  g.ashX = 1.18;
  if (!g.jet) g.jet = { x: 0, y: 0, bank: 0, pitch: 0, speed: 0, alt: 0, hdg: 90, throttle: 0.2, fuel: 20, msl: 0, gun: 0, lockT: 0, lockId: -1 };
  backdrop(ctx, g);
  drawCarrier(ctx, W / 2 + 330, 560, 0.85);
  drawJet(ctx, 330, 612, 0.78, 0.05, 0.3, g.time, g.parts);
  ctx.fillStyle = 'rgba(5,9,13,0.58)';
  ctx.fillRect(0, 0, W, H);
  const won = g.outcome === 'win';
  hudText(ctx, won ? 'VESKAR HELD' : g.outcome === 'overrun' ? 'VESKAR OVERRUN' : 'JET DOWN', W / 2, 96, 68, won ? '#ffffff' : RED, 'center');
  hudText(ctx, won ? 'Six sorties flown. The ash line held.' : 'The ash line broke. Fly it again, pilot.', W / 2, 136, 23, '#e8f2f8', 'center');
  // grade medallion
  const grade = finalGrade(g);
  ctx.fillStyle = '#b33a12';
  ctx.beginPath(); ctx.arc(190, 262, 74, 0, 6.29); ctx.fill();
  ctx.strokeStyle = '#ffd9a0'; ctx.lineWidth = 4; ctx.stroke();
  hudText(ctx, grade, 190, 292, 84, '#ffffff', 'center');
  hudText(ctx, 'CAREER GRADE', 190, 368, 17, AMBER, 'center');
  // per-sortie table
  const tx = 330, ty = 186;
  ctx.fillStyle = 'rgba(8,14,18,0.82)';
  ctx.fillRect(tx, ty, 620, 330);
  ctx.strokeStyle = GREEN_DIM; ctx.strokeRect(tx, ty, 620, 330);
  hudText(ctx, 'SORTIE        SCORE    KILLS   LANDING   CALL', tx + 26, ty + 40, 19, GREEN);
  SORTIES.forEach((s, i) => {
    const hst = g.history[i];
    const y = ty + 82 + i * 42;
    const line = hst
      ? `${s.n} ${s.name.padEnd(12)} ${pad(hst.score, 6)}     ${hst.kills}        ${hst.landing}       ${hst.decision.toUpperCase()}`
      : `${s.n} ${s.name.padEnd(12)}  — not flown —`;
    hudText(ctx, line, tx + 26, y, 19, hst ? '#e8f2f8' : 'rgba(200,215,225,0.45)');
  });
  // right stats, on a backing panel so clouds/deck never fight the numbers
  const sx = 982;
  ctx.fillStyle = 'rgba(8,14,18,0.82)';
  ctx.fillRect(sx - 16, 192, 282, 356);
  ctx.strokeStyle = GREEN_DIM; ctx.strokeRect(sx - 16, 192, 282, 356);
  hudText(ctx, `TOTAL ${pad(g.score, 6)}`, sx, 226, 27, '#ffffff');
  hudText(ctx, `KILLS ${g.kills}`, sx, 266, 22, GREEN);
  hudText(ctx, `PUSH ${g.pushes} · DIVERT ${g.diverts}`, sx, 300, 20, AMBER);
  hudText(ctx, `VESKAR ${Math.round(g.veskar)}%`, sx, 334, 20, g.veskar < 35 ? RED : GREEN);
  hudText(ctx, `DMG ${damagePct(g)}%`, sx, 368, 20, damagePct(g) > 55 ? RED : GREEN);
  hudText(ctx, `WING ${Math.round(g.parts.wing)}% · ENG ${Math.round(g.parts.engine)}%`, sx, 398, 16, GREEN_DIM);
  hudText(ctx, `RADAR ${Math.round(g.parts.radar)}% · REFITS ${g.refitsTaken.length}/12`, sx, 424, 16, GREEN_DIM);
  drawSilhouette(ctx, sx + 70, 492, 0.95, g.parts);
  if (g.medals.length) hudText(ctx, `MEDALS: ${g.medals.join(' · ')}`, W / 2, 566, 21, AMBER, 'center');
  else hudText(ctx, 'MEDALS: none — push 3 fronts or trap an S landing', W / 2, 566, 20, 'rgba(220,235,240,0.8)', 'center');
  ctx.fillStyle = '#b33a12';
  ctx.fillRect(W / 2 - 190, 606, 380, 70);
  ctx.strokeStyle = '#ffd9a0'; ctx.lineWidth = 3;
  ctx.strokeRect(W / 2 - 190, 606, 380, 70);
  hudText(ctx, '↻  NEW CAREER', W / 2, 652, 33, '#ffffff', 'center');
  hudText(ctx, 'R restarts instantly · same seed, same ash', W / 2, 712, 18, GREEN, 'center');
}
