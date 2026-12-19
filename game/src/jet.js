// The interceptor itself: big grey twin-engine jet in chase view, orange afterburners,
// plus the small top-down silhouette used by the damage panel. Original vector art.
import { clamp } from './config.js';

export function drawJet(ctx, cx, cy, scale, bank, throttle, time, parts) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(bank * 0.5);
  // Chase-camera foreshortening: compress the airframe vertically so the jet
  // reads as seen from behind-below, not as a flat top-down plan view.
  ctx.scale(scale, scale * 0.74);
  const wingDroop = parts && parts.wing > 55 ? 14 : 0;

  // afterburner glow behind everything
  for (const ex of [-34, 34]) {
    const flick = 0.85 + Math.sin(time * 41 + ex) * 0.15;
    const len = (60 + throttle * 130) * flick;
    const flame = ctx.createLinearGradient(0, 66, 0, 66 + len);
    flame.addColorStop(0, 'rgba(255,246,200,0.98)');
    flame.addColorStop(0.25, 'rgba(255,170,50,0.95)');
    flame.addColorStop(0.6, 'rgba(255,90,20,0.75)');
    flame.addColorStop(1, 'rgba(255,60,10,0)');
    ctx.fillStyle = flame;
    ctx.beginPath();
    ctx.moveTo(ex - 17, 62);
    ctx.quadraticCurveTo(ex, 66 + len, ex + 17, 62);
    ctx.closePath(); ctx.fill();
    const halo = ctx.createRadialGradient(ex, 70, 2, ex, 70, 74);
    halo.addColorStop(0, 'rgba(255,160,60,0.55)');
    halo.addColorStop(1, 'rgba(255,120,30,0)');
    ctx.fillStyle = halo;
    ctx.beginPath(); ctx.arc(ex, 70, 74, 0, 6.29); ctx.fill();
  }

  const body = ctx.createLinearGradient(-70, 0, 70, 0);
  body.addColorStop(0, '#5c646d');
  body.addColorStop(0.35, '#9aa3ab');
  body.addColorStop(0.55, '#c3cad0');
  body.addColorStop(1, '#565e66');

  // main wings, swept, with tip rails + underwing missiles
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * 38, -6);
    ctx.lineTo(side * 318, 62 + wingDroop);
    ctx.lineTo(side * 330, 84 + wingDroop);
    ctx.lineTo(side * 120, 74);
    ctx.lineTo(side * 44, 66);
    ctx.closePath();
    ctx.fillStyle = side < 0 ? '#7d868f' : '#8d959e';
    ctx.fill();
    ctx.strokeStyle = 'rgba(30,36,42,0.65)'; ctx.lineWidth = 2.5; ctx.stroke();
    // wing panel lines + flap split
    ctx.strokeStyle = 'rgba(40,48,56,0.5)'; ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(side * 90, 26); ctx.lineTo(side * 300, 76 + wingDroop);
    ctx.moveTo(side * 150, 44); ctx.lineTo(side * 158, 72);
    ctx.moveTo(side * 230, 58); ctx.lineTo(side * 238, 80 + wingDroop * 0.7);
    ctx.stroke();
    // orange squadron stripe + VK marking
    ctx.fillStyle = '#e8641e';
    ctx.beginPath();
    ctx.moveTo(side * 252, 52 + wingDroop * 0.8);
    ctx.lineTo(side * 292, 62 + wingDroop);
    ctx.lineTo(side * 296, 76 + wingDroop);
    ctx.lineTo(side * 256, 66 + wingDroop * 0.8);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#2c333a';
    ctx.font = 'bold 21px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('VK-07', side * 175, 62);
    // underwing missile
    ctx.save();
    ctx.translate(side * 205, 84 + wingDroop * 0.6);
    ctx.fillStyle = '#d6dde2';
    ctx.beginPath(); ctx.ellipse(0, 0, 34, 8, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#39424b';
    ctx.beginPath();
    ctx.moveTo(-30, 0); ctx.lineTo(-44, -13); ctx.lineTo(-40, 0); ctx.lineTo(-44, 13);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#c73e1d';
    ctx.fillRect(24, -3, 9, 6);
    ctx.restore();
    // wingtip rail missile
    ctx.fillStyle = '#c9d1d8';
    ctx.beginPath(); ctx.ellipse(side * 332, 76 + wingDroop, 26, 6, side * 0.12, 0, 6.29); ctx.fill();
  }

  // tailplanes
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * 30, 52);
    ctx.lineTo(side * 168, 118);
    ctx.lineTo(side * 176, 134);
    ctx.lineTo(side * 42, 92);
    ctx.closePath();
    ctx.fillStyle = '#78818a'; ctx.fill();
    ctx.strokeStyle = 'rgba(30,36,42,0.6)'; ctx.lineWidth = 2.5; ctx.stroke();
  }

  // fuselage spine, nose away from camera
  ctx.beginPath();
  ctx.moveTo(0, -196);
  ctx.quadraticCurveTo(30, -150, 42, -70);
  ctx.quadraticCurveTo(56, 10, 54, 66);
  ctx.lineTo(-54, 66);
  ctx.quadraticCurveTo(-56, 10, -42, -70);
  ctx.quadraticCurveTo(-30, -150, 0, -196);
  ctx.closePath();
  ctx.fillStyle = body; ctx.fill();
  ctx.strokeStyle = 'rgba(28,34,40,0.7)'; ctx.lineWidth = 3; ctx.stroke();
  // spine highlight + panel rings
  ctx.strokeStyle = 'rgba(235,242,246,0.55)'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(-6, -170); ctx.quadraticCurveTo(-14, -60, -12, 40); ctx.stroke();
  ctx.strokeStyle = 'rgba(40,48,56,0.45)'; ctx.lineWidth = 2;
  for (const y of [-120, -64, -6, 38]) {
    ctx.beginPath(); ctx.moveTo(-40, y); ctx.quadraticCurveTo(0, y + 9, 40, y); ctx.stroke();
  }
  // intakes
  for (const side of [-1, 1]) {
    ctx.fillStyle = '#454e57';
    ctx.beginPath();
    ctx.moveTo(side * 40, -58); ctx.lineTo(side * 74, -30); ctx.lineTo(side * 70, 40); ctx.lineTo(side * 46, 44);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#141a20';
    ctx.beginPath(); ctx.ellipse(side * 60, -34, 13, 9, side * 0.4, 0, 6.29); ctx.fill();
  }
  // canopy bubble, lit glass
  const glass = ctx.createLinearGradient(-24, -168, 24, -96);
  glass.addColorStop(0, '#bfe6ff');
  glass.addColorStop(0.4, '#3d7ea8');
  glass.addColorStop(1, '#12242f');
  ctx.beginPath();
  ctx.moveTo(0, -178);
  ctx.quadraticCurveTo(25, -150, 23, -112);
  ctx.quadraticCurveTo(12, -92, 0, -92);
  ctx.quadraticCurveTo(-12, -92, -23, -112);
  ctx.quadraticCurveTo(-25, -150, 0, -178);
  ctx.closePath();
  ctx.fillStyle = glass; ctx.fill();
  ctx.strokeStyle = '#232a31'; ctx.lineWidth = 3; ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(-11, -164); ctx.quadraticCurveTo(-16, -132, -12, -108); ctx.stroke();

  // twin canted tails with ash-grey tips
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.translate(side * 40, 8);
    ctx.rotate(side * 0.34);
    ctx.beginPath();
    ctx.moveTo(-13, 58); ctx.lineTo(-9, -118); ctx.lineTo(15, -132); ctx.lineTo(17, 58);
    ctx.closePath();
    const tail = ctx.createLinearGradient(-14, 0, 18, 0);
    tail.addColorStop(0, '#4c545d'); tail.addColorStop(0.6, '#878f98'); tail.addColorStop(1, '#3c434b');
    ctx.fillStyle = tail; ctx.fill();
    ctx.strokeStyle = 'rgba(24,30,36,0.75)'; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.fillStyle = '#e8641e';
    ctx.fillRect(-9, -132, 26, 20);
    ctx.fillStyle = '#f2f5f7';
    ctx.font = 'bold 17px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('07', 3, -82);
    ctx.restore();
  }

  // engine nozzles, hottest points in frame
  for (const ex of [-34, 34]) {
    ctx.fillStyle = '#2a3036';
    ctx.beginPath(); ctx.arc(ex, 62, 24, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#171c21';
    ctx.beginPath(); ctx.arc(ex, 62, 18, 0, 6.29); ctx.fill();
    const core = ctx.createRadialGradient(ex, 62, 1, ex, 62, 16);
    core.addColorStop(0, '#fff6d8');
    core.addColorStop(0.4, '#ffb03a');
    core.addColorStop(1, '#d63c08');
    ctx.fillStyle = core;
    ctx.beginPath(); ctx.arc(ex, 62, 14.5, 0, 6.29); ctx.fill();
    // nozzle petals
    ctx.strokeStyle = 'rgba(200,210,218,0.6)'; ctx.lineWidth = 2;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * 6.29;
      ctx.beginPath();
      ctx.moveTo(ex + Math.cos(a) * 15, 62 + Math.sin(a) * 15);
      ctx.lineTo(ex + Math.cos(a) * 23, 62 + Math.sin(a) * 23);
      ctx.stroke();
    }
  }
  // damage smoke from a hurt engine
  if (parts && parts.engine > 35) {
    for (let i = 0; i < 6; i++) {
      const p = ((time * 0.9 + i / 6) % 1);
      ctx.fillStyle = `rgba(40,38,38,${0.42 * (1 - p)})`;
      ctx.beginPath();
      ctx.arc(34 + p * 46, 78 + p * 120, 9 + p * 30, 0, 6.29);
      ctx.fill();
    }
  }
  ctx.restore();
}

// Small top-down silhouette; each part tinted by its damage for the HUD/refit panels.
export function drawSilhouette(ctx, cx, cy, scale, parts) {
  const tint = (d) => (d > 65 ? '#ff4545' : d > 32 ? '#ffb347' : '#5dff8f');
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  ctx.lineWidth = 2.4 / scale * 0.9;
  // wings
  ctx.strokeStyle = tint(parts.wing);
  ctx.beginPath();
  ctx.moveTo(-8, -2); ctx.lineTo(-52, 26); ctx.lineTo(-52, 34); ctx.lineTo(-8, 20);
  ctx.moveTo(8, -2); ctx.lineTo(52, 26); ctx.lineTo(52, 34); ctx.lineTo(8, 20);
  ctx.stroke();
  // fuselage + nose
  ctx.strokeStyle = tint(parts.radar);
  ctx.beginPath();
  ctx.moveTo(0, -52); ctx.lineTo(8, -16); ctx.lineTo(9, 34); ctx.lineTo(-9, 34); ctx.lineTo(-8, -16);
  ctx.closePath(); ctx.stroke();
  ctx.beginPath(); ctx.arc(0, -30, 6, 0, 6.29); ctx.stroke();
  // tails + engines
  ctx.strokeStyle = tint(parts.engine);
  ctx.beginPath();
  ctx.moveTo(-7, 28); ctx.lineTo(-28, 46); ctx.lineTo(-26, 52); ctx.lineTo(-6, 40);
  ctx.moveTo(7, 28); ctx.lineTo(28, 46); ctx.lineTo(26, 52); ctx.lineTo(6, 40);
  ctx.stroke();
  ctx.beginPath(); ctx.arc(-7, 40, 4.5, 0, 6.29); ctx.stroke();
  ctx.beginPath(); ctx.arc(7, 40, 4.5, 0, 6.29); ctx.stroke();
  ctx.restore();
  return clamp(parts.wing + parts.engine + parts.radar, 0, 300);
}
