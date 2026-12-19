// ASHLINE INTERCEPTOR — main loop and game rules.
// Six sorties over Veskar Reach: lock drones, fire missiles, mind fuel and per-part
// damage, answer the ash front (PUSH or DIVERT), trap on the carrier, refit, repeat.
import { W, H, SORTIES, CARRIER_SPEED, clamp, gradeFor } from './config.js';
import { newCareer, startSortie, spawnDrone, offerRefits, applyRefit, awardMedals, damagePct } from './career.js';
import { render } from './render.js';
import { attachInput, hitCircle, hitRect, FIRE_BTN, PUSH_BTN, DIVERT_BTN } from './input.js';
import { AudioEngine } from './audio.js';
import { droneScreen, explode } from './drones.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 7) || 7;
const audio = new AudioEngine();

let g = newCareer(seed);
if (params.get('shot')) applyShot(g, params.get('shot'));

function say(msg) { status.textContent = msg; }

function startCareer() {
  const muted = g.muted;
  g = newCareer(seed);
  g.muted = muted;
  audio.ensure(); audio.setMuted(muted);
  startSortie(g);
  say('Sortie 1. Lock a drone and fire.');
}

function quota() {
  return SORTIES[g.sortieIdx].quota + (g.decision === 'push' ? 2 : 0);
}

function addScore(base, x, y, label) {
  const mul = (g.decision === 'push' ? 2 : 1) * g.stats.scoreMul;
  const pts = Math.round(base * mul);
  g.score += pts; g.sortieScore += pts;
  if (label) g.popups.push({ x, y, text: `+${pts} ${label}`, color: '#ffe9a3', t: 0 });
  return pts;
}

function fire() {
  if (g.screen === 'landing') { trapLanding(); return; }
  if (g.screen !== 'fly' || g.paused) return;
  const j = g.jet;
  if (j.fireCd > 0) return;
  const target = g.drones.find((d) => d.id === j.lockId && !d.dead);
  if (target && j.lockT >= 1 && j.msl > 0) {
    j.msl--; j.fireCd = 0.55;
    const side = j.msl % 2 ? 1 : -1;
    const sx = W / 2 + j.x * 90 + side * 205;
    const sy = 660;
    g.missiles.push({ x: sx, y: sy, angle: -1.2, targetId: target.id, trail: [{ x: sx, y: sy }], t: 0 });
    audio.launch();
    say('Missile away.');
  } else if (j.gun > 0) {
    if (target && j.lockT >= 1 && j.msl <= 0) { g.message = 'NO MISSILES — GUN ONLY'; g.messageT = 1.6; }
    j.gun = Math.max(0, j.gun - 4); j.fireCd = 0.16;
    const cx = W / 2 + j.x * 40, cy = 360 - j.y * 30;
    for (const side of [-1, 1]) {
      g.tracers.push({
        x: W / 2 + j.x * 90 + side * 120, y: 620,
        vx: (cx - (W / 2 + side * 120)) * 2.6 + (g.rng() - 0.5) * 90,
        vy: (cy - 620) * 2.6, hostile: false, t: 0,
      });
    }
    audio.gun();
    // gun hits whatever sits inside the reticle cone
    for (const d of g.drones) {
      const p = droneScreen(g, d);
      const distPx = Math.hypot(p.x - cx, p.y - cy);
      if (distPx < (g.stats.gunHits === 2 ? 92 : 68) && d.dist < 950) {
        d.hp -= 1 / g.stats.gunHits;
        if (d.hp <= 0) killDrone(d, p.x, p.y, 700);
        break;
      }
    }
  } else {
    g.message = 'WEAPONS DRY — DIVERT TO THE CARRIER';
    g.messageT = 2;
  }
}

function killDrone(d, x, y, base = 1200) {
  if (d.dead) return;
  d.dead = true;
  g.kills++; g.sortieKills++;
  explode(g, x, y, d.dist < 520);
  addScore(base, x, y - 44, 'DRONE DOWN');
  audio.explosion();
  if (g.jet.lockId === d.id) { g.jet.lockId = -1; g.jet.lockT = 0; }
  say(`Drone down. ${g.sortieKills} of ${quota()}.`);
}

function hurtJet(amount, part) {
  if (g.jet.hurtCd > 0) return;
  g.jet.hurtCd = 0.35;
  const keys = part ? [part] : ['wing', 'engine', 'radar'];
  const key = keys[Math.floor(g.rng() * keys.length)];
  g.parts[key] = clamp(g.parts[key] + amount * g.stats.armour, 0, 100);
  g.shake = Math.max(g.shake, 8);
  audio.hurt();
  g.popups.push({ x: W / 2, y: 470, text: `${key.toUpperCase()} HIT`, color: '#ff8a70', t: 0 });
  if (damagePct(g) >= 100 || g.parts.engine >= 100) endCareer('down');
}

function endCareer(outcome) {
  g.outcome = outcome;
  g.screen = 'debrief';
  awardMedals(g);
  if (outcome === 'win') audio.chime(); else audio.explosion();
  say(outcome === 'win' ? 'Veskar held.' : 'Career over.');
}

function beginLanding() {
  if (g.decision === 'offered' || g.decision === 'none') g.decision = 'clear';
  g.screen = 'landing';
  g.landing = {
    dist: 1, offsetX: (g.rng() * 2 - 1) * 0.55,
    glide: (g.rng() * 2 - 1) * 0.7, targetSpeed: CARRIER_SPEED, t: 0,
  };
  g.jet.speed = 240; g.jet.alt = 900; g.jet.throttle = 0.45;
  g.message = 'CARRIER IN SIGHT — FLY THE PAPI';
  g.messageT = 3;
  say('Carrier approach. Centre the deck and trap with Space.');
}

function trapLanding() {
  if (g.screen !== 'landing') return;
  const L = g.landing;
  const align = clamp(1 - Math.abs(L.offsetX) / 0.8, 0, 1);
  const glideK = clamp(1 - Math.abs(L.glide) / 0.9, 0, 1);
  const speedK = clamp(1 - Math.abs(g.jet.speed - L.targetSpeed) / 130, 0, 1);
  const early = L.dist > 0.45 ? 0.55 : 1; // trapping from far out is sloppy
  const quality = (align * 0.45 + glideK * 0.35 + speedK * 0.2) * early;
  const grade = gradeFor(quality);
  if (quality < 0.22) {
    g.parts.wing = clamp(g.parts.wing + 22, 0, 100);
    g.parts.engine = clamp(g.parts.engine + 14, 0, 100);
    g.popups.push({ x: W / 2, y: 300, text: 'HARD TRAP — AIRFRAME BENT', color: '#ff8a70', t: 0 });
    audio.hurt();
  } else {
    addScore(300 + quality * 900, W / 2, 300, `LANDING ${grade}`);
    audio.chime();
  }
  g.history.push({
    sortie: g.sortieIdx + 1, score: g.sortieScore, kills: g.sortieKills,
    landing: grade, decision: g.decision === 'push' ? 'push' : g.decision === 'divert' ? 'divert' : 'clear',
  });
  awardMedals(g);
  if (damagePct(g) >= 100) { endCareer('down'); return; }
  if (g.sortieIdx >= 5) { endCareer(g.veskar > 0 ? 'win' : 'overrun'); return; }
  g.sortieIdx++;
  offerRefits(g);
  g.screen = 'refit';
  g.cockpit = false;
  say(`Landing grade ${grade}. Choose a refit.`);
}

function chooseDecision(push) {
  if (g.decision !== 'offered' || g.screen !== 'fly' || g.paused) return;
  if (push) {
    g.decision = 'push'; g.pushes++;
    g.message = 'PUSHING THROUGH THE ASH — ×2 SCORE';
    g.messageT = 3;
    audio.klaxon();
    say('Pushing. Double score, ash damage ticking.');
  } else {
    g.decision = 'divert'; g.diverts++;
    addScore(400, W / 2, 280, 'SAFE DIVERT');
    g.message = 'DIVERTING TO THE CARRIER';
    g.messageT = 2.4;
    beginLanding();
    say('Diverting to the carrier.');
  }
}

function pickRefit(i) {
  if (g.screen !== 'refit' || !g.offers[i]) return;
  applyRefit(g, g.offers[i]);
  audio.chime();
  startSortie(g);
  say(`Refit fitted. Sortie ${g.sortieIdx + 1}.`);
}

const input = attachInput(canvas, {
  key(k) {
    audio.ensure();
    if (k === 'm') { g.muted = !g.muted; audio.setMuted(g.muted); return; }
    if (k === 'r') { startCareer(); return; }
    if (g.screen === 'title' && (k === 'enter' || k === ' ')) { startCareer(); return; }
    if (g.screen === 'debrief' && (k === 'enter' || k === ' ')) { startCareer(); return; }
    if (k === 'p' && (g.screen === 'fly' || g.screen === 'landing')) { g.paused = !g.paused; return; }
    if (g.paused) return;
    if (k === 'v' && (g.screen === 'fly' || g.screen === 'landing')) { g.cockpit = !g.cockpit; audio.click(); return; }
    if (k === ' ' || k === 'f') { fire(); return; }
    if (g.decision === 'offered' && k === 'y') chooseDecision(true);
    if (g.decision === 'offered' && k === 'n') chooseDecision(false);
    if (g.screen === 'refit' && ['1', '2', '3'].includes(k)) pickRefit(Number(k) - 1);
  },
  click(x, y) {
    audio.ensure();
    if (g.screen === 'title') {
      if (hitRect(x, y, { x: W / 2 - 170, y: 262, w: 340, h: 68 })) startCareer();
      return;
    }
    if (g.screen === 'debrief') {
      if (hitRect(x, y, { x: W / 2 - 190, y: 606, w: 380, h: 70 })) startCareer();
      return;
    }
    if (hitRect(x, y, { x: 1052, y: 16, w: 96, h: 36 })) { g.cockpit = !g.cockpit; return; }
    if (hitRect(x, y, { x: 1160, y: 16, w: 96, h: 36 })) { g.muted = !g.muted; audio.setMuted(g.muted); return; }
    if (g.paused) return; // PUSH/DIVERT/refit/FIRE clicks must not bypass pause
    if (g.decision === 'offered') {
      if (hitRect(x, y, PUSH_BTN)) { chooseDecision(true); return; }
      if (hitRect(x, y, DIVERT_BTN)) { chooseDecision(false); return; }
    }
    if (g.screen === 'refit') {
      for (let i = 0; i < 3; i++) {
        if (hitRect(x, y, { x: 40 + i * 408, y: 566, w: 384, h: 168 })) { pickRefit(i); return; }
      }
      return;
    }
    if (hitCircle(x, y, FIRE_BTN)) { fire(); return; }
    if ((g.screen === 'fly' || g.screen === 'landing') && x < 1000) fire();
  },
  throttle(v) {
    if (g.jet) g.jet.throttle = clamp(v, 0.08, 1);
  },
});

function updateFly(dt) {
  const j = g.jet;
  const s = SORTIES[g.sortieIdx];
  g.sortieT += dt;
  const axis = input.axis();
  let steerX = axis.x, steerY = axis.y;
  if (input.mouse.seen && (performance.now() - input.mouse.t < 2500 || input.mouse.down) && axis.x === 0 && axis.y === 0 && !g.shotMode) {
    steerX = clamp((input.mouse.x - W / 2) / 340, -1, 1);
    steerY = clamp((input.mouse.y - 400) / 300, -1, 1);
    if (Math.abs(steerX) < 0.12) steerX = 0;
    if (Math.abs(steerY) < 0.12) steerY = 0;
  }
  const agility = g.stats.agility * (g.parts.wing > 60 ? 0.62 : 1);
  j.bank += (steerX * 0.85 - j.bank) * Math.min(1, dt * 5 * agility);
  j.pitch += (-steerY * 0.6 - j.pitch) * Math.min(1, dt * 4);
  j.x = clamp(j.x + j.bank * dt * 0.85, -1, 1);
  j.y = clamp(j.y + steerY * dt * 0.75, -1, 1);
  j.hdg = ((j.hdg + j.bank * dt * 26) % 360 + 360) % 360;
  if (input.throttleUp()) j.throttle = clamp(j.throttle + dt * 0.55, 0.08, 1);
  if (input.throttleDown()) j.throttle = clamp(j.throttle - dt * 0.55, 0.08, 1);
  const targetSpeed = 240 + j.throttle * (g.stats.topSpeed - 240) - Math.max(0, -steerY) * 60;
  j.speed += (targetSpeed - j.speed) * Math.min(1, dt * 0.9);
  j.alt = clamp(j.alt - steerY * dt * 420 + j.pitch * dt * 160, 240, 4200);
  j.fuel -= dt * (0.55 + j.throttle * 0.85);
  j.fireCd = Math.max(0, j.fireCd - dt);
  j.hurtCd = Math.max(0, j.hurtCd - dt);
  if (j.fuel <= 0) {
    j.fuel = 0;
    g.message = 'FUEL EXHAUSTED — GLIDING TO THE CARRIER';
    g.messageT = 3;
    g.parts.engine = clamp(g.parts.engine + 10, 0, 100);
    beginLanding();
    return;
  }

  // ash wall closes; the decision is offered once, mid-sortie
  const closeRate = 0.011 + s.ash * 0.014;
  g.ashX = Math.max(g.decision === 'push' ? 0.42 : 0.58, g.ashX - dt * closeRate);
  if (g.decision === 'none' && (g.sortieKills >= Math.ceil(quota() * 0.45) || g.sortieT > 42)) {
    g.decision = 'offered'; g.decisionT = 0;
    audio.klaxon();
    say('Ash front closing. Push or divert? Y push, N divert.');
  }
  if (g.decision === 'offered') {
    // Ignoring the ash front is not free: auto-divert after a 12s grace.
    g.decisionT += dt;
    const left = Math.ceil(12 - g.decisionT);
    if (left <= 0) { chooseDecision(false); return; }
    g.message = `ASH FRONT — AUTO-DIVERT IN ${left}s · Y PUSH / N DIVERT`;
    g.messageT = 0.25;
  }
  if (g.decision === 'push') {
    // ash abrasion ticks, unless intake filters are fitted
    if (!g.stats.filter && g.rng() < dt * 0.5) {
      g.parts.engine = clamp(g.parts.engine + 1.4 * g.stats.armour, 0, 100);
    }
    if (g.rng() < dt * 0.35) g.parts.radar = clamp(g.parts.radar + 1.1 * g.stats.armour, 0, 100);
    if (damagePct(g) >= 100) { endCareer('down'); return; }
  }

  // drones close in, weave, shoot, and leak past to hit Veskar
  g.spawnT -= dt;
  if (g.spawnT <= 0 && g.drones.filter((d) => !d.dead).length < 5) {
    spawnDrone(g);
    g.spawnT = 2.6;
  }
  for (const d of g.drones) {
    if (d.dead) continue;
    d.dist -= dt * (95 + j.speed * 0.16);
    d.x += (d.vx + Math.sin(g.time * 1.7 + d.wob) * 0.05) * dt;
    d.y += (d.vy + Math.cos(g.time * 1.3 + d.wob) * 0.04) * dt;
    d.x = clamp(d.x, -1.05, 1.05); d.y = clamp(d.y, -0.85, 0.85);
    d.shootT -= dt;
    if (d.shootT <= 0 && d.dist < 1050) {
      d.shootT = 2.8 + g.rng() * 2.6;
      const p = droneScreen(g, d);
      g.tracers.push({
        x: p.x, y: p.y,
        vx: (W / 2 + j.x * 90 - p.x) * 1.15 + (g.rng() - 0.5) * 130,
        vy: (600 - p.y) * 1.15 + (g.rng() - 0.5) * 90,
        hostile: true, t: 0,
      });
    }
    if (d.dist < 130) {
      d.dead = true;
      g.veskar = clamp(g.veskar - 7, 0, 100);
      g.popups.push({ x: W / 2, y: 250, text: 'DRONE LEAKED — VESKAR HIT', color: '#ff8a70', t: 0 });
      audio.hurt();
      if (g.veskar <= 0) { endCareer('overrun'); return; }
    }
  }
  g.drones = g.drones.filter((d) => !d.dead);

  // lock-on: nearest drone to the reticle builds lock, radar damage slows it
  const cx = W / 2 + j.x * 40, cy = 360 - j.y * 30;
  let best = null, bestPx = 1e9;
  for (const d of g.drones) {
    const p = droneScreen(g, d);
    const px = Math.hypot(p.x - cx, p.y - cy);
    if (px < bestPx) { bestPx = px; best = d; }
  }
  if (best && bestPx < 330) {
    if (j.lockId !== best.id) { j.lockId = best.id; j.lockT = 0; }
    const was = j.lockT;
    const radarK = g.parts.radar > 60 ? 0.45 : 1;
    j.lockT = clamp(j.lockT + dt * 1.15 * g.stats.lockRate * radarK, 0, 1);
    if (was < 1 && j.lockT >= 1) { audio.lockBeep(true); say('Lock. Fire.'); }
    else if (Math.floor(was * 4) !== Math.floor(j.lockT * 4)) audio.lockBeep(false);
  } else {
    j.lockT = Math.max(0, j.lockT - dt * 1.6);
    if (j.lockT === 0) j.lockId = -1;
  }

  updateWeapons(dt);

  if (g.sortieKills >= quota()) {
    g.message = 'SECTOR CLEAR — RETURN TO THE CARRIER';
    g.messageT = 3;
    audio.chime();
    beginLanding();
  }
}

function updateWeapons(dt) {
  for (const m of g.missiles) {
    m.t += dt;
    const target = g.drones.find((d) => d.id === m.targetId && !d.dead);
    if (target) {
      const p = droneScreen(g, target);
      const want = Math.atan2(p.y - m.y, p.x - m.x);
      let diff = want - m.angle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      m.angle += clamp(diff, -dt * (g.stats.seeker ? 7 : 4.6), dt * (g.stats.seeker ? 7 : 4.6));
      if (Math.hypot(p.x - m.x, p.y - m.y) < 46) {
        m.t = 99;
        killDrone(target, p.x, p.y, 1200);
        continue;
      }
    }
    const speed = 780;
    m.x += Math.cos(m.angle) * speed * dt;
    m.y += Math.sin(m.angle) * speed * dt;
    m.trail.push({ x: m.x, y: m.y });
    if (m.trail.length > 42) m.trail.shift();
  }
  g.missiles = g.missiles.filter((m) => m.t < 3.2 && m.x > -80 && m.x < W + 80 && m.y > -80 && m.y < H + 80);

  for (const t of g.tracers) {
    t.t += dt;
    t.x += t.vx * dt; t.y += t.vy * dt;
    if (t.hostile && g.screen === 'fly') {
      const jx = W / 2 + g.jet.x * 90, jy = 600;
      if (Math.hypot(t.x - jx, t.y - jy) < 105 && t.t > 0.25) {
        t.t = 99;
        if (g.rng() >= g.stats.flare) hurtJet(6 + g.rng() * 6);
        else g.popups.push({ x: jx, y: 500, text: 'FLARES — MISS', color: '#ffe9a3', t: 0 });
      }
    }
  }
  g.tracers = g.tracers.filter((t) => t.t < 1.4);
}

function updateLanding(dt) {
  const L = g.landing;
  const j = g.jet;
  L.t += dt;
  L.dist = Math.max(0, L.dist - dt * 0.075);
  const axis = input.axis();
  let steerX = axis.x, steerY = axis.y;
  if (input.mouse.seen && (performance.now() - input.mouse.t < 2500 || input.mouse.down) && axis.x === 0 && axis.y === 0 && !g.shotMode) {
    steerX = clamp((input.mouse.x - W / 2) / 380, -1, 1);
    steerY = clamp((input.mouse.y - 400) / 320, -1, 1);
  }
  j.bank += (steerX * 0.5 - j.bank) * Math.min(1, dt * 4);
  j.x = clamp(j.x + steerX * dt * 0.7, -1, 1);
  L.offsetX = clamp(L.offsetX - steerX * dt * 0.5, -1, 1);
  L.glide = clamp(L.glide - steerY * dt * 0.55, -1, 1);
  if (input.throttleUp()) j.throttle = clamp(j.throttle + dt * 0.5, 0.08, 1);
  if (input.throttleDown()) j.throttle = clamp(j.throttle - dt * 0.5, 0.08, 1);
  const targetSpeed = 110 + j.throttle * 190;
  j.speed += (targetSpeed - j.speed) * Math.min(1, dt);
  j.alt = clamp(120 + L.dist * 780 + L.glide * 90, 60, 1400);
  j.hdg = 92;
  j.fuel = Math.max(0, j.fuel - dt * 0.5);
  j.fireCd = Math.max(0, j.fireCd - dt);
  if (L.dist <= 0.02) trapLanding();
}

function update(dt) {
  g.time += dt;
  g.shake = Math.max(0, g.shake - dt * 26);
  g.flash = Math.max(0, g.flash - dt * 1.8);
  g.messageT = Math.max(0, g.messageT - dt);
  for (const p of g.particles) {
    p.t += dt;
    p.x += p.vx * dt; p.y += p.vy * dt;
    p.vx *= 0.94; p.vy = p.vy * 0.94 - 26 * dt;
  }
  g.particles = g.particles.filter((p) => p.t < p.life);
  for (const p of g.popups) { p.t += dt; p.y -= dt * 42; }
  g.popups = g.popups.filter((p) => p.t < 1.7);
  if (g.paused) return;
  if (g.screen === 'fly') updateFly(dt);
  else if (g.screen === 'landing') updateLanding(dt);
  audio.setThrottle(g.jet ? g.jet.throttle : 0.3, g.screen === 'fly' || g.screen === 'landing');
}

let last = performance.now();
function frame(now) {
  const dt = clamp((now - last) / 1000, 0, 0.05);
  last = now;
  if (!g.shotMode) update(dt);
  render(ctx, g);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Test/automation handle: lets a playtest drive real rules without pixel-hunting.
window.__ashline = {
  get state() { return g; },
  start: startCareer,
  fire,
  push: () => chooseDecision(true),
  divert: () => chooseDecision(false),
  trap: trapLanding,
  refit: pickRefit,
  view: () => { g.cockpit = !g.cockpit; },
  hurt: (n) => hurtJet(n || 30, 'engine'),
};
