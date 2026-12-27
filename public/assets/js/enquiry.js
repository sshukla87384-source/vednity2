/** The enquiry form: remembers why the visitor came, checks the boxes, sends without leaving the page. */
import { $, $$, el, post, busy, track } from './tools.js';

$$('[data-lead-form]').forEach((form) => {
  const query = new URLSearchParams(window.location.search);
  const status = $('[data-lead-status]', form); const button = $('button[type="submit"]', form);
  if (query.get('need')) $$('input[name="need"]', form).forEach((box) => { if (box.value === query.get('need')) box.checked = true; });
  if (query.get('site')) { form.elements.checked_site.value = query.get('site').slice(0, 300); if (!form.elements.business.value) form.elements.business.value = query.get('site').replace(/^https?:\/\//, '').replace(/\/.*$/, '').slice(0, 140); }
  if (query.get('score')) form.elements.checked_score.value = query.get('score').slice(0, 20);

  // Fetched when the form is first touched: it proves the form was open for a few seconds.
  let token;
  const ask = () => { if (!token) token = fetch('/api/form-token').then((res) => res.json()).then((data) => { form.elements.t.value = data.token; }).catch(() => { token = null; }); };
  form.addEventListener('focusin', ask, { once: true }); form.addEventListener('pointerdown', ask, { once: true });

  const showErrors = (errors) => {
    $$('[data-error-for]', form).forEach((node) => {
      const text = errors[node.dataset.errorFor] || ''; node.textContent = text;
      const field = form.elements[node.dataset.errorFor]; if (text) field.setAttribute('aria-invalid', 'true'); else field.removeAttribute('aria-invalid');
    });
    const first = $('[aria-invalid="true"]', form); if (first) first.focus();
  };
  form.addEventListener('input', (event) => { if (event.target.getAttribute('aria-invalid')) { event.target.removeAttribute('aria-invalid'); $(`[data-error-for="${event.target.name}"]`, form).textContent = ''; } });

  form.addEventListener('submit', async (event) => {
    event.preventDefault(); status.textContent = '';
    const fields = new FormData(form); const body = Object.fromEntries(fields); body.need = fields.getAll('need'); body.page = window.location.pathname;
    busy(button, true);
    try {
      const { data } = await post('/api/lead', body);
      if (!data || !data.ok) { if (data && data.errors) showErrors(data.errors); status.textContent = (data && data.message) || 'That did not send. Try again, or message us on WhatsApp.'; return; }
      track('generate_lead', { need: body.need.join(', ') });
      const done = el('div', 'sent'); done.tabIndex = -1; done.setAttribute('role', 'status');
      const more = el('a', 'btn', 'Continue on WhatsApp'); more.href = data.whatsapp; more.rel = 'noopener';
      done.append(el('h2', 'huge', 'Got it. Thank you.'), el('p', 'lead', `A person will reply within ${data.replyTime}. In a hurry? Your message is ready to send on WhatsApp too.`), more);
      form.replaceWith(done); done.focus({ preventScroll: true }); done.scrollIntoView({ behavior: 'smooth', block: 'center' });
    } catch { status.textContent = 'We could not reach our server. Message us on WhatsApp instead.'; } finally { busy(button, false); }
  });
});
