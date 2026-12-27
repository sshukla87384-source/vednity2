/** Small conveniences for the admin. Only adding a picture depends on this file. */
import { $, $$, busy } from './tools.js';

/* The setup link carries its key after the #, which browsers never send to a server or write in a log. */
const setup = $('[data-setup]');
if (setup) {
  const take = () => {
    const key = new URLSearchParams(window.location.hash.slice(1)).get('key'); if (!key) return;
    $('[name="key"]', setup).value = key; $('[data-key-row]', setup).hidden = true;
    window.history.replaceState(null, '', window.location.pathname);
  };
  take(); window.addEventListener('hashchange', take);
}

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
