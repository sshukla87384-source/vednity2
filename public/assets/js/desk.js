/** Small conveniences for the private pages. Only adding a picture depends on this file. */
import { $, $$, busy } from './tools.js';

$$('[data-show]').forEach((button) => {
  const field = document.getElementById(button.dataset.show); button.hidden = false;
  button.addEventListener('click', () => { const hidden = field.type === 'password'; field.type = hidden ? 'text' : 'password'; button.textContent = hidden ? 'Hide' : 'Show'; });
});

$$('form').forEach((form) => form.addEventListener('submit', (event) => {
  if (form.dataset.sure && !window.confirm(form.dataset.sure)) { event.preventDefault(); return; }
  const button = event.submitter;
  // Disabling the button at once would drop its own value from what is sent.
  if (button && button.dataset.busy) setTimeout(() => busy(button, true), 0);
}));
// Coming back with the back button shows the page as it was left, button and all.
window.addEventListener('pageshow', (event) => { if (event.persisted) window.location.reload(); });

/* Messages: sent without leaving the page, and new ones appear by themselves while it is open. */
const live = $('[data-live]');
if (live) {
  const list = $('[data-live-list]', live); const form = $('form', live); const error = $('[data-live-error]', live); const button = $('button', form); const box = $('textarea', form); let sending = false;
  const show = (page, force) => { const fresh = page && page.querySelector('[data-live-list]'); if (!fresh || (fresh.innerHTML === list.innerHTML && !force)) return Boolean(fresh); const was = $$('li', list).length; list.innerHTML = fresh.innerHTML; $$('li', list).slice(was).forEach((node) => node.classList.add('is-fresh')); return true; };
  const read = async (res) => new DOMParser().parseFromString(await res.text(), 'text/html');
  form.addEventListener('submit', async (event) => {
    event.preventDefault(); event.stopImmediatePropagation(); if (sending || !box.value.trim()) return; sending = true; error.textContent = ''; busy(button, true);
    try {
      const res = await fetch(form.action, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(new FormData(form)) });
      if (!res.ok || !/done=(said|sent)/.test(res.url)) throw new Error('refused'); show(await read(res)); box.value = ''; const last = $$('li', list).pop(); if (last) last.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    } catch { error.textContent = navigator.onLine ? 'That was not sent. Reload the page and try again.' : 'You are offline. Connect and send it again.'; }
    busy(button, false); sending = false;
  }, true);
  setInterval(async () => { if (document.hidden || sending || !navigator.onLine) return; try { const res = await fetch(window.location.pathname, { headers: { Accept: 'text/html' } }); if (res.ok && !res.redirected) show(await read(res)); } catch { /* the next round will do */ } }, 20000);
}
// A link to one closed drawer opens it.
const drawer = () => { const node = window.location.hash.length > 1 && document.getElementById(window.location.hash.slice(1)); if (node && node.matches('details')) { node.open = true; node.scrollIntoView({ block: 'start' }); } };
drawer(); window.addEventListener('hashchange', drawer);
$$('[data-copy]').forEach((node) => node.addEventListener('click', async () => { try { await navigator.clipboard.writeText(node.textContent.trim()); node.classList.add('is-copied'); setTimeout(() => node.classList.remove('is-copied'), 1600); } catch { /* it can still be selected by hand */ } }));
if ($('[data-hours]')) import(`./hours.js${new URL(import.meta.url).search}`);

/* A photo from a phone is 5 to 10 MB. Shrink it here, which also drops the place it was taken. */
const drop = $('[data-drop]');
if (drop) {
  const MAX = 1800; const file = $('[data-drop-file]', drop); const label = $('[data-drop-label]', drop); const error = $('[data-drop-error]'); const data = $('[data-drop-data]');
  const shrink = async (blob) => {
    const picture = await createImageBitmap(blob, { imageOrientation: 'from-image' });
    const scale = Math.min(1, MAX / Math.max(picture.width, picture.height));
    const canvas = document.createElement('canvas'); canvas.width = Math.round(picture.width * scale); canvas.height = Math.round(picture.height * scale);
    const pen = canvas.getContext('2d'); pen.fillStyle = '#fff'; pen.fillRect(0, 0, canvas.width, canvas.height); pen.imageSmoothingQuality = 'high'; pen.drawImage(picture, 0, 0, canvas.width, canvas.height);
    // Safari cannot write WebP and quietly returns a PNG, so ask for JPEG there.
    const webp = canvas.toDataURL('image/webp', 0.84);
    return { url: webp.startsWith('data:image/webp') ? webp : canvas.toDataURL('image/jpeg', 0.86), width: canvas.width, height: canvas.height };
  };
  file.addEventListener('change', async () => {
    const [chosen] = file.files; if (!chosen) return;
    error.textContent = ''; label.textContent = 'Preparing…';
    try {
      const { url, width, height } = await shrink(chosen);
      if (width < 200 || height < 150) throw new Error('small');
      const img = new Image(); img.src = url; img.alt = 'The picture you chose'; img.width = width; img.height = height;
      $('[data-drop-view]', drop).replaceChildren(img); data.value = url; label.textContent = 'Choose another';
    } catch (reason) {
      error.textContent = reason.message === 'small' ? 'That picture is too small. Use one at least 800 pixels wide.' : 'That picture could not be opened. Try a JPG or PNG photo.';
      label.textContent = 'Choose a photo';
    }
  });
}
