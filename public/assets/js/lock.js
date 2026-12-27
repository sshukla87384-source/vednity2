/**
 * The padlock on the sign-in pages: a body, a shackle and four number wheels, drawn by light.js.
 * Every key turns a wheel, though never to the digit that was typed. A wrong password shakes the
 * lock, a right one opens it and turns it into the tick. When someone makes an account the lock
 * starts open and snaps shut instead.
 */
import { lightSet, mul, place } from './light.js';

const RAD = Math.PI / 180;
const WHEELS = [-0.6, -0.2, 0.2, 0.6];
const BITS = Array.from({ length: 20 }, (_, i) => ({ shape: ['dot', 'pill', 'ring'][i % 3], a: i * 137.5 * RAD + 0.4, far: 2.3 + ((i * 7) % 5) * 0.55, up: 1 + ((i * 3) % 4) * 0.55, size: 0.75 + ((i * 5) % 4) * 0.16, spin: (i % 2 ? 1 : -1) * (2 + (i % 5) * 0.6) }));
const ITEMS = [{ shape: 'body' }, { shape: 'shackle' }, ...WHEELS.map(() => ({ shape: 'wheel' })), ...WHEELS.map(() => ({ shape: 'digits', tone: 1 })), { shape: 'tick' }, ...BITS];
const UNIT = place([0, 0, 0], [0, 0, 0], 1 / 8000);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const outBack = (p) => { const q = clamp(p) - 1; return 1 + 2.4 * q * q * q + 1.4 * q * q; };
const inCubic = (p) => clamp(p) ** 3;

/** A value that moves like something with weight. */
const spring = (value, stiff = 170, damp = 15) => ({ v: value, to: value, speed: 0, step(dt) { this.speed += ((this.to - this.v) * stiff - this.speed * damp) * dt; this.v += this.speed * dt; return this.v; }, jump(x) { this.v = x; this.to = x; this.speed = 0; } });

export async function lockScene(stage, { unlocked = false, anchor, onLamps, anyway = false, force = false, maxDpr = 2 } = {}) {
  const canvas = stage.querySelector('canvas');
  const set = await lightSet(canvas, { items: ITEMS, shapes: stage.dataset.shapes, eye: [0, -2.9, 15], look: [0, 0, 0.2], lens: 26, spread: 36, azimuth: 112, elevation: 52, soft: 1.15, anyway: anyway || force, maxDpr, keep: anyway });
  if (!set) return null;

  const OPEN = { lift: 0.6, swing: -62 };
  const s = {
    lift: spring(unlocked ? OPEN.lift : 0, 420, 17), swing: spring(unlocked ? OPEN.swing : 0, 150, 13),
    yaw: spring(0, 90, 11), pitch: spring(0, 90, 11), roll: spring(0, 120, 9), high: spring(2, 210, 13), part: spring(0, 60, 12), line: spring(0, 60, 14), centre: spring(0, 46, 13),
    wheels: WHEELS.map((_, i) => spring(-36 * ((i * 3 + 7) % 10), 260, 19)),
  };
  const now = { x: 0, y: 0 }; const aim = { x: 0, y: 0 };
  let clock = 0; let spin = 0; let whirl = 0; let whirlTo = 0; let shake = 0; let typed = 0; let won = -1; let shut = false; let last = 0; let began = 0; let frame = 0;

  /** The place the lock belongs, as a point and a size on the canvas. */
  function home(reach) {
    const board = canvas.getBoundingClientRect(); const box = anchor.getBoundingClientRect(); const c = s.centre.v;
    const cx = (box.left + box.width / 2 - board.left) / board.width; const cy = (box.top + box.height / 2 - board.top) / board.height; const h = box.height / board.height;
    const x = cx + (0.5 - cx) * c; const y = cy + (0.36 - cy) * c; const tall = h + (Math.min(0.36, 0.46 * board.width / board.height) - h) * c;
    const at = (sy) => reach(x * 2 - 1, 1 - 2 * sy, s.high.v);
    return { at: at(y), size: (at(y - tall / 2)[1] - at(y + tall / 2)[1]) / 3.05 };
  }

  function pose(reach) {
    const { at, size } = home(reach); const t = clock; const w = won < 0 ? -1 : t - won;
    const wobble = shake > 0.002 ? Math.sin(t * 44) * shake : 0;
    const leave = w < 0 ? 0 : inCubic((w - 1.12) / 0.34); const body = size * (1 - leave);
    const turn = [(-4 + 4 * Math.sin(t * 0.8) + s.pitch.v - now.y * 12) * RAD, (7 * Math.cos(t * 0.63) + s.yaw.v + now.x * 17 + leave * 170) * RAD, (2.4 * Math.sin(t * 0.55) + s.roll.v + wobble * 9) * RAD];
    const lock = mul(place([at[0] + wobble * 0.2 * size, at[1] + 0.05 * Math.sin(t * 0.9), at[2] + 0.1 * Math.sin(t * 1.1)], turn, Math.max(body, 1e-4)), place([0, -0.6, 0], [0, 0, 0], 1));
    const rattle = whirl > 60 ? Math.abs(Math.sin(t * 31)) * 0.035 : 0;
    // The shackle rises, then swings round its left leg.
    const shackle = mul(mul(lock, place([-0.6, 1.31 + s.lift.v + rattle, 0], [0, s.swing.v * RAD, 0], 1)), place([0.6, 0, 0], [0, 0, 0], 1));
    const wheels = WHEELS.map((x, i) => mul(mul(lock, place([x, -0.1, 0], [s.wheels[i].v * RAD, 0, 0], 1)), UNIT));
    const gone = leave >= 1; const parts = [gone ? null : mul(lock, UNIT), gone ? null : mul(shackle, UNIT), ...wheels.map((m) => (gone ? null : m)), ...wheels.map((m) => (gone ? null : m))];
    const show = w < 0 ? 0 : clamp((w - 1.3) / 0.62); const lift = outBack(show);
    const tick = show ? mul(place([at[0], at[1], at[2] + 0.5 * Math.sin(show * Math.PI)], [(6 * Math.sin(t * 0.9) - now.y * 10) * RAD, ((1 - show) ** 2 * -260 + 9 * Math.cos(t * 0.7) + now.x * 14) * RAD, (1 - lift) * -40 * RAD], size * 1.5 * Math.max(lift, 1e-4)), UNIT) : null;
    const f = w < 0 ? 0 : w - 1.34;
    const bits = BITS.map((b, i) => {
      const p = f - (i % 5) * 0.025; if (p <= 0) return null;
      const go = 1 - Math.exp(-3.1 * p); const grow = clamp(p / 0.16) * size * b.size * 1.15;
      return mul(place([at[0] + Math.cos(b.a) * b.far * go * size, at[1] + (Math.sin(b.a) * b.far * go - 0.5 * p * p) * size, Math.max(0.35, at[2] * 0.6 + b.up * go * size - 0.35 * p * p)], [b.spin * p * 1.3, b.spin * p, b.a + b.spin * p * 0.5], Math.max(grow, 1e-4)), UNIT);
    });
    return [...parts, tick, ...bits];
  }

  function move(dt) {
    clock += dt; [s.lift, s.swing, s.yaw, s.pitch, s.roll, s.high, s.part, s.line, s.centre, ...s.wheels].forEach((x) => x.step(dt));
    now.x += (aim.x - now.x) * Math.min(dt * 5, 1); now.y += (aim.y - now.y) * Math.min(dt * 5, 1);
    whirl += (whirlTo - whirl) * Math.min(dt * 5, 1); spin += whirl * dt; shake *= Math.exp(-dt * 5.2);
    if (whirlTo) s.wheels.forEach((x, i) => { x.to -= dt * (150 + i * 45); });
    if (!whirlTo && spin) { const near = Math.round(spin / 360) * 360; spin += (near - spin) * Math.min(dt * 5, 1); if (Math.abs(spin - near) < 0.05) spin = 0; }
  }
  const paint = () => {
    const lamps = set.draw({ t: clock, px: now.x, py: now.y, spin, part: s.part.v, line: clamp(s.line.v), intro: anyway ? 1 : (clock - began) / 1.4, pose });
    if (onLamps) onLamps(lamps);
  };

  /* A phone that struggles gets a softer picture. */
  const sharp = [2, 1.4, 1]; let slow = 0; let seen = 0;
  function tick(time) {
    frame = 0; if (document.hidden) return;
    const passed = last ? time - last : 16; last = time;
    for (let left = Math.min(passed / 1000, 0.1); left > 0; left -= 0.008) move(Math.min(left, 0.008));
    seen += 1; if (passed > 30) slow += 1;
    if (seen >= 40) { if (slow > 20 && sharp.length > 1) { sharp.shift(); set.sharpness(sharp[0]); } seen = 0; slow = 0; }
    paint(); frame = requestAnimationFrame(tick);
  }
  const run = () => { if (!frame && !anyway) { last = 0; frame = requestAnimationFrame(tick); } };
  document.addEventListener('visibilitychange', run);
  if (!anyway) { set.sharpness(sharp[0]); run(); }

  const settle = () => s.wheels.forEach((x) => { x.to = Math.round(x.to / 36) * 36; });
  const wait = (ms) => new Promise((done) => { setTimeout(done, ms); });
  return {
    look(x, y) { aim.x = clamp(x, -1, 1); aim.y = clamp(y, -1, 1); },
    lean(side) { s.yaw.to = side * 13; s.pitch.to = side ? -5 : 0; },
    /** One key: the next wheel rolls on, the lock dips under the finger. */
    key(added = true) {
      if (won >= 0) return;
      const i = ((added ? typed : typed - 1) % 4 + 4) % 4; typed = Math.max(0, typed + (added ? 1 : -1));
      s.wheels[i].to += (added ? -36 : 36) * (1 + Math.floor(Math.random() * 3)); s.high.speed -= 5.5; s.roll.speed += (i - 1.5) * (added ? -22 : 16); s.pitch.speed += added ? 46 : -26;
    },
    busy(on) { whirlTo = on ? 330 : 0; if (!on) settle(); },
    no() { shake = 1; typed = 0; s.high.speed -= 7; s.wheels.forEach((x, i) => { x.to = Math.round(x.v / 36) * 36 + 36 * (3 + i); }); },
    blocked(on) { if (on === shut) return; shut = on; s.high.to = on ? 0.95 : 2; s.line.to = on ? 0.94 : 0; },
    /** Resolves when there has been time to enjoy it. */
    async win() {
      whirlTo = 0; s.line.to = 0; s.high.to = 2; s.yaw.to = 0; s.pitch.to = 0; s.centre.to = 1;
      s.wheels.forEach((x, i) => { x.to = Math.round(x.v / 360) * 360 - 720 - 360 * (i > 1); });
      await wait(anyway ? 0 : 520); won = clock - 0.42;
      if (unlocked) { s.swing.to = 0; await wait(anyway ? 0 : 170); s.lift.to = 0; s.high.speed -= 13; } else { s.lift.to = OPEN.lift; s.high.speed += 9; await wait(anyway ? 0 : 120); s.swing.to = OPEN.swing; }
      s.part.to = 24; await wait(anyway ? 0 : 1900);
    },
    /** For drawing stills: puts every part where it is going, then draws at the given moment of the win. */
    still({ open = false, after = -1 } = {}) { s.lift.jump(open ? OPEN.lift : 0); s.swing.jump(open ? OPEN.swing : 0); clock = 20; won = after < 0 ? -1 : 20 - after; if (after >= 0) s.part.jump(24); paint(); },
    stop() { cancelAnimationFrame(frame); frame = 1; },
  };
}
