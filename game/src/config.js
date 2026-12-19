// ASHLINE INTERCEPTOR — shared constants, seeded RNG and career tables.
export const W = 1280;
export const H = 800;
export const GREEN = '#5dff8f';
export const GREEN_DIM = 'rgba(93,255,143,0.55)';
export const AMBER = '#ffb347';
export const RED = '#ff4545';
export const INK = '#0b0e13';
export const CARRIER_SPEED = 165; // target trap speed on the PAPI approach, knots

export function makeRng(seed) {
  let a = (seed >>> 0) || 1;
  return function rng() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const SORTIES = [
  { n: 1, name: 'FIRST ASH', front: 1, quota: 4, drones: 6, ash: 0.25, place: 'Kargu Shoal' },
  { n: 2, name: 'BLACK COAST', front: 1, quota: 5, drones: 8, ash: 0.38, place: 'Tessel Bay' },
  { n: 3, name: 'EMBER GATE', front: 2, quota: 6, drones: 10, ash: 0.52, place: 'Mount Veyra' },
  { n: 4, name: 'GREY HOUR', front: 2, quota: 7, drones: 12, ash: 0.66, place: 'Osker Channel' },
  { n: 5, name: 'FALLING SKY', front: 3, quota: 8, drones: 14, ash: 0.82, place: 'Rhu Caldera' },
  { n: 6, name: 'LAST LIGHT', front: 3, quota: 9, drones: 16, ash: 1.0, place: 'Veskar Crown' },
];

// The 12-refit pool. Three are offered between sorties; every one changes a real number.
export const REFITS = [
  { id: 'msl', name: 'EXTRA MISSILES', desc: '+6 missiles every sortie', icon: 'MSL' },
  { id: 'armour', name: 'ASH ARMOUR', desc: 'Ash + drone damage -40%', icon: 'ARM' },
  { id: 'tank', name: 'DROP TANK', desc: '+45% fuel capacity', icon: 'FUEL' },
  { id: 'radar', name: 'WIDE RADAR', desc: 'Lock-on 60% faster', icon: 'RDR' },
  { id: 'engine', name: 'HOT TURBINES', desc: '+12% top speed, faster climb', icon: 'ENG' },
  { id: 'wing', name: 'PATCHED WING', desc: 'Repair wing fully, +agility', icon: 'WING' },
  { id: 'gun', name: 'HEAVY GUN', desc: 'Gun kills in 2 hits, wider cone', icon: 'GUN' },
  { id: 'flare', name: 'FLARE POD', desc: 'Drone hits miss 35% of the time', icon: 'FLR' },
  { id: 'seeker', name: 'ASH SEEKER', desc: 'Missiles home through ash', icon: 'SEEK' },
  { id: 'crew', name: 'DECK CREW', desc: 'Repair all parts 35%', icon: 'CREW' },
  { id: 'filter', name: 'INTAKE FILTERS', desc: 'No ash engine damage', icon: 'FLT' },
  { id: 'hud', name: 'BRIGHT HUD', desc: '+25% score, clearer targets', icon: 'HUD' },
];

export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const pad = (v, n) => String(Math.max(0, Math.round(v))).padStart(n, '0');

export function gradeFor(score01) {
  if (score01 >= 0.92) return 'S';
  if (score01 >= 0.8) return 'A';
  if (score01 >= 0.65) return 'B';
  if (score01 >= 0.45) return 'C';
  return 'D';
}
