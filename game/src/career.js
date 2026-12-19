// Career state: one pilot, six sorties, three ash fronts, refits, medals, debrief maths.
import { SORTIES, REFITS, makeRng, clamp, gradeFor } from './config.js';

export function newCareer(seed = 7) {
  const rng = makeRng(seed);
  return {
    seed, rng,
    screen: 'title', // title | fly | landing | refit | debrief
    paused: false, muted: false, cockpit: false,
    time: 0, shake: 0, flash: 0,
    sortieIdx: 0,
    score: 0, kills: 0, pushes: 0, diverts: 0,
    veskar: 100, // island-chain integrity; 0 = overrun = lose
    parts: { wing: 0, engine: 0, radar: 0 }, // damage % per part
    refitsTaken: [],
    medals: [],
    history: [], // {sortie, score, kills, landing, decision}
    // flight state, reset each sortie
    jet: null, drones: [], missiles: [], tracers: [], particles: [], popups: [],
    decision: 'none', decisionT: 0, // none | offered | push | divert | clear
    landing: null, outcome: null,
    message: '', messageT: 0,
    offers: [],
    droneSeq: 1, // per-career, so a restarted career replays identical ids
    stats: { missiles: 8, fuelCap: 100, armour: 1, lockRate: 1, topSpeed: 780, gunHits: 3, flare: 0, seeker: false, filter: false, scoreMul: 1, agility: 1 },
  };
}

export function damagePct(g) {
  return Math.round((g.parts.wing + g.parts.engine + g.parts.radar) / 3);
}

export function startSortie(g) {
  const s = SORTIES[g.sortieIdx];
  g.screen = 'fly';
  g.decision = 'none'; g.decisionT = 0;
  g.jet = {
    x: 0, y: 0, bank: 0, pitch: 0,
    speed: 642, alt: 2080, hdg: 47, throttle: 0.78,
    fuel: g.stats.fuelCap, msl: g.stats.missiles, gun: 400,
    lockT: 0, lockId: -1, fireCd: 0, hurtCd: 0,
  };
  g.drones = []; g.missiles = []; g.tracers = []; g.particles = []; g.popups = [];
  g.sortieKills = 0; g.sortieScore = 0; g.spawned = 0; g.spawnT = 0.4; g.sortieT = 0;
  g.ashX = 1.25; // ash wall position, closes toward 0.55 during the sortie
  g.message = `SORTIE ${s.n} — ${s.name} · ${s.place.toUpperCase()}`;
  g.messageT = 3.2;
  spawnDrone(g); spawnDrone(g); spawnDrone(g);
}

export function spawnDrone(g) {
  // Quota-aware waves (GLM-5.2 patch): leaked drones are replaced, so the
  // quota is always achievable and the sky never sits empty; leaks still
  // punish Veskar, so ignoring drones loses the chain instead of stalling.
  const alive = g.drones.filter((d) => !d.dead).length;
  const quota = SORTIES[g.sortieIdx].quota + (g.decision === 'push' ? 2 : 0);
  if ((g.sortieKills || 0) + alive >= quota + 2) return;
  g.spawned++;
  const r = g.rng;
  g.drones.push({
    id: g.droneSeq++,
    x: (r() * 2 - 1) * 0.75, y: (r() * 2 - 1) * 0.5,
    dist: 900 + r() * 700, hp: 1, vx: (r() * 2 - 1) * 0.12, vy: (r() * 2 - 1) * 0.08,
    shootT: 2.5 + r() * 3.5, wob: r() * 6.28, dead: false,
  });
}

export function offerRefits(g) {
  const pool = REFITS.filter((r) => !g.refitsTaken.includes(r.id));
  const offers = [];
  const start = Math.floor(g.rng() * pool.length);
  for (let i = 0; i < 3 && i < pool.length; i++) offers.push(pool[(start + i * 4) % pool.length]);
  g.offers = [...new Map(offers.map((o) => [o.id, o])).values()];
  while (g.offers.length < 3 && pool.length > g.offers.length) {
    const cand = pool[Math.floor(g.rng() * pool.length)];
    if (!g.offers.includes(cand)) g.offers.push(cand);
  }
}

export function applyRefit(g, refit) {
  g.refitsTaken.push(refit.id);
  const st = g.stats;
  if (refit.id === 'msl') st.missiles += 6;
  if (refit.id === 'armour') st.armour *= 0.6;
  if (refit.id === 'tank') st.fuelCap = Math.round(st.fuelCap * 1.45);
  if (refit.id === 'radar') st.lockRate *= 1.6;
  if (refit.id === 'engine') st.topSpeed = Math.round(st.topSpeed * 1.12);
  if (refit.id === 'wing') { g.parts.wing = 0; st.agility *= 1.25; }
  if (refit.id === 'gun') st.gunHits = 2;
  if (refit.id === 'flare') st.flare = 0.35;
  if (refit.id === 'seeker') st.seeker = true;
  if (refit.id === 'crew') for (const k of Object.keys(g.parts)) g.parts[k] = Math.max(0, g.parts[k] - 35);
  if (refit.id === 'filter') st.filter = true;
  if (refit.id === 'hud') st.scoreMul *= 1.25;
}

export function awardMedals(g) {
  const m = [];
  if (g.kills >= 20) m.push('ASH ACE');
  if (g.pushes >= 3) m.push('FRONT RUNNER');
  if (g.history.some((h) => h.landing === 'S')) m.push('DECK MASTER');
  if (g.veskar >= 85) m.push('VESKAR SHIELD');
  if (damagePct(g) <= 25 && g.history.length >= 6) m.push('UNTOUCHED');
  g.medals = m;
  return m;
}

export function finalGrade(g) {
  const maxScore = 42000;
  const v = clamp(g.score / maxScore, 0, 1) * 0.55 + (g.veskar / 100) * 0.3 + (1 - damagePct(g) / 100) * 0.15;
  return gradeFor(v);
}
