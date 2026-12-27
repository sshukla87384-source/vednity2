/** The website check: one site, or two side by side, then ways to keep and share the result. */
import { $, $$, el, post, busy, track, mark, svg } from './tools.js';

const RANK = { fail: 0, warn: 1, pass: 2 };
const onCheckPage = /\/check\/?$/.test(window.location.pathname);
const tidy = (address) => address.trim().replace(/^https?:\/\//i, '').replace(/\/+$/, '');
const count = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
const rowOf = (result, id) => result.rows.find((row) => row.id === id);
let last = null;

/* The ring: one segment per check, coloured by how it went */
function drawRing(ring, states) {
  ring.replaceChildren();
  const step = 360 / states.length; const gap = 7;
  const at = (angle, r) => { const a = (angle - 90) * Math.PI / 180; return `${(60 + Math.cos(a) * r).toFixed(2)} ${(60 + Math.sin(a) * r).toFixed(2)}`; };
  states.forEach((state, i) => {
    const from = i * step + gap / 2; const to = (i + 1) * step - gap / 2;
    const path = svg('path', { d: `M${at(from, 50)}A50 50 0 0 1 ${at(to, 50)}`, class: `ring__part ring__part--${state}`, fill: 'none', 'stroke-width': 13 });
    path.style.animationDelay = `${i * 45}ms`;
    ring.append(path);
  });
}
$$('[data-score]').forEach((card) => {
  const passed = Number($('[data-score-count]', card).textContent); const total = Number($('[data-score-total]', card).textContent);
  drawRing($('[data-score-ring]', card), Array.from({ length: total }, (_, i) => (i < passed ? 'pass' : i < total - 1 ? 'fail' : 'warn')));
});

function showScore(result) {
  const card = $('[data-score]');
  $('[data-score-site]', card).textContent = result.site;
  $('[data-score-tag]', card).textContent = new Date(result.checkedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  $('[data-score-count]', card).textContent = result.passed; $('[data-score-total]', card).textContent = result.total;
  $('[data-score-note]', card).textContent = result.note;
  const order = [...result.rows].sort((a, b) => RANK[a.status] - RANK[b.status]);
  drawRing($('[data-score-ring]', card), [...result.rows].sort((a, b) => RANK[b.status] - RANK[a.status]).map((row) => row.status));
  $('[data-score-rows]', card).replaceChildren(...order.map((row) => {
    const li = el('li', `row row--${row.status}`); const sign = el('span', 'row__mark'); sign.append(mark(row.status));
    li.append(sign, el('span', 'row__label', row.label), el('span', 'row__value', row.value)); return li;
  }));
  card.classList.add('is-real');
  $('[data-after]').hidden = false;
}

function showVersus(result, rival) {
  const section = $('[data-versus]'); if (!section) return;
  section.hidden = !rival; if (!rival) return;
  const behind = []; let ahead = 0;
  const cell = (row) => { const td = el('td', `is-${row.status}`); td.append(mark(row.status), el('span', '', row.value)); return td; };
  $('[data-versus-you]', section).textContent = result.site; $('[data-versus-them]', section).textContent = rival.site;
  $('[data-versus-rows]', section).replaceChildren(...result.rows.map((row) => {
    const theirs = rowOf(rival, row.id); const tr = el('tr'); const gap = RANK[row.status] - RANK[theirs.status];
    if (gap < 0) { tr.className = 'is-behind'; behind.push(row.label); }
    if (gap > 0) ahead += 1;
    const th = el('th', '', row.label); th.scope = 'row'; tr.append(th, cell(row), cell(theirs)); return tr;
  }));
  $('[data-versus-you-total]', section).textContent = `${result.passed} of ${result.total}`;
  $('[data-versus-them-total]', section).textContent = `${rival.passed} of ${rival.total}`;
  $('[data-versus-verdict]', section).textContent = behind.length ? `They do better on ${count(behind.length, 'line')}: ${behind.join(', ')}. Start there.`
    : ahead ? `You are ahead on ${count(ahead, 'line')} and behind on none.` : 'Level on every line. The difference is in what a machine cannot read.';
}

function showFixes(result, rival) {
  const section = $('[data-fixes]'); if (!section) return;
  const list = $('[data-fixes-list]', section);
  $$('.alert', section).forEach((node) => node.remove());
  (result.alerts || []).forEach((text) => list.before(el('p', 'alert', text)));
  const todo = result.fixOrder.map((id) => rowOf(result, id)).filter(Boolean);
  list.replaceChildren(...(todo.length ? todo : [{ label: 'Nothing urgent', value: '', fix: 'The basics are in place. The full audit looks at what a machine cannot: your listing, your ads and your competitors.' }]).map((row) => {
    const li = el('li'); const head = el('h3', '', row.label); if (row.value) head.append(el('span', '', row.value));
    li.append(head, el('p', '', row.fix));
    const theirs = rival && row.id && rowOf(rival, row.id);
    if (theirs && theirs.status === 'pass') li.append(el('p', 'fixes__rival', `${rival.site} already has this right.`));
    return li;
  }));
  section.hidden = false;
}

function remember(result, rival, address, rivalAddress) {
  const query = `?url=${encodeURIComponent(address)}${rival ? `&rival=${encodeURIComponent(rivalAddress)}` : ''}`;
  const link = `${window.location.origin}/check${query}`;
  const score = `${result.passed} of ${result.total}`;
  last = { link };
  $$('[data-checked-site]').forEach((input) => { input.value = result.url; });
  $$('[data-checked-score]').forEach((input) => { input.value = score; });
  $$('#lead-business').forEach((input) => { if (!input.value) input.value = result.site; });
  $$('[data-audit-link]').forEach((a) => { if (a.getAttribute('href')[0] !== '#') a.href = `/contact?need=${encodeURIComponent('Full audit')}&site=${encodeURIComponent(result.url)}&score=${encodeURIComponent(score)}`; });
  const lines = [`Website check for ${result.site}: ${score} passed.`];
  if (rival) lines.push(`${rival.site}: ${rival.passed} of ${rival.total} passed.`);
  const todo = result.fixOrder.slice(0, 3).map((id) => rowOf(result, id)).filter(Boolean);
  if (todo.length) lines.push('', 'Fix first:', ...todo.map((row, i) => `${i + 1}. ${row.label}: ${row.value}`));
  lines.push('', `Full result: ${link}`);
  $$('[data-share-wa]').forEach((a) => { a.href = `https://wa.me/?text=${encodeURIComponent(lines.join('\n'))}`; });
  $$('[data-compare-link]').forEach((a) => { a.href = `/check?url=${encodeURIComponent(address)}`; });
  if (onCheckPage) window.history.replaceState(null, '', `/check${query}`);
}

async function run(form, address, rivalAddress) {
  const button = $('button[type="submit"]', form); const status = $('[data-check-status]', form); const card = $('[data-score]');
  status.textContent = ''; busy(button, true); card.classList.add('is-busy');
  try {
    const [mine, theirs] = await Promise.all([
      post('/api/check', { url: address }),
      rivalAddress ? post('/api/check', { url: rivalAddress }).catch(() => ({ data: null })) : null,
    ]);
    const result = mine.data;
    if (!result || !result.ok) { status.textContent = (result && result.message) || 'The check did not finish. Try again in a minute.'; return; }
    const rival = theirs && theirs.data && theirs.data.ok ? theirs.data : null;
    showScore(result); showVersus(result, rival); showFixes(result, rival); remember(result, rival, tidy(address), rival ? tidy(rivalAddress) : '');
    let line = `${result.site}: ${result.passed} of ${result.total} passed.`;
    if (rival) line += ` ${rival.site}: ${rival.passed} of ${rival.total}.`;
    else if (rivalAddress) line += ` We could not read the other website. ${(theirs && theirs.data && theirs.data.message) || ''}`;
    status.textContent = line;
    track('website_check', { passed: result.passed, compared: rival ? 'yes' : 'no' });
    const target = rival ? $('[data-versus]') : card;
    if (rival || window.matchMedia('(max-width: 899px)').matches) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
  } catch {
    status.textContent = 'We could not reach our server. Check your connection and try again.';
  } finally { busy(button, false); card.classList.remove('is-busy'); }
}

$$('[data-check-form]').forEach((form) => {
  const input = form.elements.url; const rivalInput = form.elements.rival; const button = $('button[type="submit"]', form); const plain = button.textContent;
  const relabel = () => { if (!button.disabled) button.textContent = rivalInput && rivalInput.value.trim() ? 'Compare the two' : plain; };
  const go = () => {
    const address = input.value.trim(); let rival = rivalInput ? rivalInput.value.trim() : '';
    if (!address) { $('[data-check-status]', form).textContent = 'Type your website address, for example yourbusiness.com.'; input.focus(); return; }
    if (tidy(rival).toLowerCase() === tidy(address).toLowerCase()) rival = '';
    run(form, address, rival);
  };
  if (rivalInput) rivalInput.addEventListener('input', relabel);
  form.addEventListener('submit', (event) => { event.preventDefault(); go(); });
  // A shared link carries the address, so the same check runs for whoever opens it.
  const query = new URLSearchParams(window.location.search);
  if (onCheckPage && query.get('url')) {
    input.value = query.get('url').slice(0, 300);
    if (rivalInput && query.get('rival')) rivalInput.value = query.get('rival').slice(0, 300);
    relabel(); go();
  }
});

$$('[data-print-result]').forEach((button) => button.addEventListener('click', () => { document.documentElement.classList.add('print-result'); window.print(); }));
window.addEventListener('afterprint', () => document.documentElement.classList.remove('print-result'));
$$('[data-copy-link]').forEach((button) => button.addEventListener('click', () => {
  if (!last) return;
  const note = $('[data-result-status]');
  const say = (copied) => { note.textContent = copied ? 'Link copied. Whoever opens it sees this check run again.' : last.link; };
  if (navigator.clipboard) navigator.clipboard.writeText(last.link).then(() => say(true), () => say(false)); else say(false);
}));
