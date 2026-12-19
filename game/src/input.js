// Keyboard + mouse. Held keys steer; taps fire, toggle views and pick refits.
import { W, H } from './config.js';
import { FIRE_BTN, THROTTLE, PUSH_BTN, DIVERT_BTN } from './hud.js';

export function attachInput(canvas, actions) {
  const held = new Set();
  const mouse = { x: W / 2, y: H / 2, down: false, seen: false, t: 0 };

  window.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
    if (e.repeat) return;
    held.add(k);
    actions.key(k, true);
  });
  window.addEventListener('keyup', (e) => {
    held.delete(e.key.toLowerCase());
  });
  window.addEventListener('blur', () => held.clear());

  function toGame(e) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * W,
      y: ((e.clientY - rect.top) / rect.height) * H,
    };
  }
  canvas.addEventListener('pointermove', (e) => {
    const p = toGame(e);
    mouse.x = p.x; mouse.y = p.y; mouse.seen = true; mouse.t = performance.now();
    if (mouse.down && Math.abs(p.x - THROTTLE.x) < 46 && p.y > THROTTLE.y - 30 && p.y < THROTTLE.y + THROTTLE.h + 30) {
      actions.throttle(1 - (p.y - THROTTLE.y) / THROTTLE.h);
    }
  });
  canvas.addEventListener('pointerdown', (e) => {
    const p = toGame(e);
    mouse.x = p.x; mouse.y = p.y; mouse.down = true; mouse.seen = true; mouse.t = performance.now();
    actions.click(p.x, p.y);
  });
  window.addEventListener('pointerup', () => { mouse.down = false; });
  window.addEventListener('pointercancel', () => { mouse.down = false; held.clear(); });

  return {
    held, mouse,
    axis() {
      let x = 0, y = 0;
      if (held.has('arrowleft') || held.has('a')) x -= 1;
      if (held.has('arrowright') || held.has('d')) x += 1;
      if (held.has('arrowup') || held.has('w')) y -= 1;
      if (held.has('arrowdown') || held.has('s')) y += 1;
      return { x, y };
    },
    throttleUp() { return held.has('shift'); },
    throttleDown() { return held.has('control') || held.has('c'); },
  };
}

export function hitCircle(x, y, c) {
  return (x - c.x) ** 2 + (y - c.y) ** 2 <= c.r ** 2;
}
export function hitRect(x, y, r) {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}
export { FIRE_BTN, THROTTLE, PUSH_BTN, DIVERT_BTN };
