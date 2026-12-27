/** Puts the three-light set behind the copy, and lets the visitor move the lamps. */
const stamp = new URL(import.meta.url).search;
const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
const roomy = window.matchMedia('(min-width: 860px)');

async function start(stage) {
  const canvas = stage.querySelector('canvas');
  const fallback = () => {
    if (stage.classList.contains('is-still')) return;
    const picture = document.createElement('picture'); const source = document.createElement('source'); const img = new Image();
    source.media = roomy.media; source.srcset = stage.dataset.wide; img.alt = ''; img.src = stage.dataset.tall;
    picture.append(source, img); canvas.replaceWith(picture); stage.classList.add('is-still');
  };
  let set;
  try {
    const [{ lightSet }, { sets }] = await Promise.all([import(`./light.js${stamp}`), import(`./sets.js${stamp}`)]);
    set = await lightSet(canvas, { ...sets[stage.dataset.set], shapes: stage.dataset.shapes, keep: calm.matches, beside: () => roomy.matches, anyway: /[?&]draw=1/.test(window.location.search) });
    if (!set) return fallback();
  } catch (error) { console.error(error); return fallback(); }

  const area = stage.parentElement;
  const aim = { x: 0, y: 0 }; const now = { x: 0, y: 0 };
  let visible = false; let frame = 0; let began = 0; let last = 0; let clock = 0; let line = 0;
  const follow = (event) => {
    const box = area.getBoundingClientRect();
    aim.x = Math.max(-1, Math.min(1, ((event.clientX - box.left) / box.width - 0.6) * 1.8));
    aim.y = Math.max(-1, Math.min(1, ((event.clientY - box.top) / box.height - 0.5) * 1.8));
  };
  area.addEventListener('pointermove', follow, { passive: true });
  area.addEventListener('pointerleave', () => { aim.x = 0; aim.y = 0; }, { passive: true });

  // Phones that struggle get a softer picture first, and a still one if that is not enough.
  const steps = [2, 1.3, 1]; let slow = 0; let frames = 0; let odd = false; let moved = 0;
  set.sharpness(steps[0]);
  area.addEventListener('pointermove', () => { moved = performance.now(); }, { passive: true });
  window.addEventListener('scroll', () => { moved = performance.now(); }, { passive: true });

  function tick(time) {
    frame = 0;
    if (!visible || document.hidden) return;
    if (!began) began = time;
    const passed = time - (last || time); const step = Math.min(passed / 1000, 0.05);
    // Left alone, the set only sways: half the frames are enough and kinder to the battery.
    odd = !odd;
    if (odd && time - began > 2000 && time - moved > 900) { frame = requestAnimationFrame(tick); return; }
    last = time; clock += step;
    if (time - began < 6000 || time - moved < 900) {
      frames += 1; if (passed > 30) slow += passed > 110 ? 6 : 1;
      if (slow > 22) {
        steps.shift(); frames = 0; slow = 0;
        if (!steps.length) { set.draw({ t: clock }); return; }
        set.sharpness(steps[0]);
      } else if (frames >= 45) { frames = 0; slow = 0; }
    }
    now.x += (aim.x - now.x) * Math.min(step * 4, 1); now.y += (aim.y - now.y) * Math.min(step * 4, 1);
    // Scrolling away brings the lamps into line, so the colours close into one shadow.
    const box = stage.getBoundingClientRect();
    const gone = Math.max(0, Math.min(1, (window.innerHeight * 0.18 - box.top) / box.height - 0.15));
    line += ((stage.dataset.set === 'hero' ? gone : 0) - line) * Math.min(step * 6, 1);
    set.draw({ t: clock, px: now.x, py: now.y, line: Math.min(line * 1.1, 1), intro: (time - began) / 1900 });
    frame = requestAnimationFrame(tick);
  }
  const wake = () => { if (visible && !frame && !calm.matches && steps.length) { last = 0; frame = requestAnimationFrame(tick); } };
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (calm.matches && visible) set.draw({ t: 0 });
    wake();
  }, { rootMargin: '80px' }).observe(stage);
  document.addEventListener('visibilitychange', wake);
  canvas.addEventListener('webglcontextlost', () => { visible = false; fallback(); });
  if (calm.matches) new ResizeObserver(() => set.draw({ t: 0 })).observe(stage);
  stage.classList.add('is-ready');
}

const near = new IntersectionObserver((entries) => entries.forEach((entry) => {
  if (entry.isIntersecting) { near.unobserve(entry.target); start(entry.target); }
}), { rootMargin: '600px' });
document.querySelectorAll('[data-set]').forEach((stage) => near.observe(stage));
