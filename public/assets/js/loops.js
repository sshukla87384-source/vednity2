/** Films play while they are on screen. The button stops them, and so does the reduced-motion setting. */
const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
document.querySelectorAll('[data-loop]').forEach((box) => {
  const video = box.querySelector('video');
  const button = box.querySelector('[data-loop-toggle]');
  let wanted = !calm;
  const show = () => { box.classList.toggle('is-paused', video.paused); button.setAttribute('aria-label', video.paused ? 'Play the film' : 'Pause the film'); };
  const play = () => video.play().catch(show);
  ['play', 'pause'].forEach((name) => video.addEventListener(name, show));
  button.addEventListener('click', () => { wanted = video.paused; if (wanted) play(); else video.pause(); });
  new IntersectionObserver(([entry]) => { if (entry.isIntersecting && wanted) play(); else video.pause(); }, { threshold: 0.25 }).observe(box);
  show();
});
