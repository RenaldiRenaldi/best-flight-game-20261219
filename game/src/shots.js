// Deterministic screenshot states (?shot=action|cockpit|sortie|end&seed=N).
// Each stages a real mid-game moment with numbers that agree with each other.
import { SORTIES } from './config.js';
import { startSortie, offerRefits, awardMedals } from './career.js';
import { explode } from './drones.js';

export function applyShot(g, shot) {
  g.shotMode = true;
  g.time = 12.4;
  if (shot === 'action') {
    g.sortieIdx = 2; // sortie 3, ash front 02
    g.score = 12480; g.kills = 14; g.veskar = 88;
    g.parts = { wing: 18, engine: 24, radar: 12 }; // DMG 18%
    startSortie(g);
    g.sortieKills = 4; g.decision = 'offered';
    g.ashX = 0.7;
    g.jet.speed = 642; g.jet.alt = 2080; g.jet.hdg = 47; g.jet.throttle = 0.84;
    g.jet.msl = 6; g.jet.fuel = 72; g.jet.bank = -0.18; g.jet.x = -0.08; g.jet.y = 0.04;
    // locked drone ahead-right, two more closing, one far left
    g.drones = [
      { id: 901, x: 0.34, y: -0.3, dist: 520, hp: 1, vx: 0, vy: 0, shootT: 9, wob: 1, dead: false },
      { id: 903, x: 0.62, y: 0.3, dist: 900, hp: 1, vx: 0, vy: 0, shootT: 9, wob: 3, dead: false },
      { id: 904, x: -0.85, y: -0.1, dist: 620, hp: 1, vx: 0, vy: 0, shootT: 9, wob: 4, dead: false },
    ];
    g.jet.lockId = 901; g.jet.lockT = 1;
    // Missile caught mid-flight (body visible, not buried in the drone),
    // contrail curving from the right wing up toward the red lock.
    const trail = [];
    for (let i = 0; i <= 22; i++) {
      const t = i / 22;
      trail.push({
        x: 838 + (806 - 838) * t + Math.sin(t * 3.1) * 52 * (1 - t),
        y: 622 + (348 - 622) * t * t - Math.sin(t * 2.4) * 26,
      });
    }
    g.missiles = [{ x: 806, y: 348, angle: -1.28, targetId: 901, trail, t: 0.8 }];
    g.popups = [{ x: 352, y: 458, text: '+1200 DRONE DOWN', color: '#ffe9a3', t: 0 }];
    g.message = ''; g.messageT = 0;
    explode(g, 392, 330, false);
    g.flash = 0; g.shake = 0;
  } else if (shot === 'cockpit') {
    g.sortieIdx = 3;
    g.score = 18920; g.kills = 21; g.veskar = 81;
    g.parts = { wing: 22, engine: 31, radar: 16 }; // DMG 23%
    startSortie(g);
    g.screen = 'landing';
    g.cockpit = true;
    g.ashX = 0.78;
    g.jet.speed = 168; g.jet.alt = 420; g.jet.hdg = 92; g.jet.throttle = 0.42;
    g.jet.msl = 4; g.jet.fuel = 46; g.jet.bank = 0.06;
    g.landing = { dist: 0.36, offsetX: 0.05, glide: 0.04, targetSpeed: 165, t: 0 };
    g.drones = [
      { id: 911, x: -0.6, y: -0.5, dist: 1100, hp: 1, vx: 0, vy: 0, shootT: 9, wob: 1, dead: false },
    ];
    g.message = ''; g.messageT = 0;
  } else if (shot === 'sortie') {
    g.sortieIdx = 3; // three flown, sortie 4 next
    g.score = 18920; g.kills = 21; g.veskar = 81; g.pushes = 2; g.diverts = 1;
    g.parts = { wing: 34, engine: 28, radar: 19 }; // DMG 27%
    g.refitsTaken = ['msl', 'armour'];
    g.stats.missiles = 14; g.stats.armour = 0.6;
    g.history = [
      { sortie: 1, score: 4200, kills: 5, landing: 'A', decision: 'push' },
      { sortie: 2, score: 6100, kills: 7, landing: 'S', decision: 'push' },
      { sortie: 3, score: 8620, kills: 9, landing: 'B', decision: 'divert' },
    ];
    awardMedals(g);
    offerRefits(g);
    g.offers = [
      { id: 'tank', name: 'DROP TANK', desc: '+45% fuel capacity', icon: 'FUEL' },
      { id: 'radar', name: 'WIDE RADAR', desc: 'Lock-on 60% faster', icon: 'RDR' },
      { id: 'crew', name: 'DECK CREW', desc: 'Repair all parts 35%', icon: 'CREW' },
    ];
    g.screen = 'refit';
    g.jet = { x: 0, y: 0, bank: 0, pitch: 0, speed: 0, alt: 0, hdg: 90, throttle: 0, fuel: 60, msl: 10, gun: 400, lockT: 0, lockId: -1 };
  } else if (shot === 'end') {
    g.sortieIdx = 5;
    g.score = 38640; g.kills = 43; g.veskar = 76; g.pushes = 4; g.diverts = 2;
    g.parts = { wing: 38, engine: 33, radar: 21 }; // DMG 31%
    g.refitsTaken = ['msl', 'armour', 'tank', 'radar', 'crew'];
    g.history = SORTIES.map((s, i) => ({
      sortie: s.n,
      score: [5400, 7200, 6100, 8100, 5600, 6240][i],
      kills: [5, 7, 6, 9, 8, 8][i],
      landing: ['A', 'S', 'B', 'A', 'B', 'S'][i],
      decision: i === 2 || i === 4 ? 'divert' : 'push',
    }));
    awardMedals(g);
    g.outcome = 'win';
    g.screen = 'debrief';
    g.jet = { x: 0, y: 0, bank: 0, pitch: 0, speed: 0, alt: 0, hdg: 90, throttle: 0.25, fuel: 34, msl: 2, gun: 180, lockT: 0, lockId: -1 };
  }
  return g;
}
