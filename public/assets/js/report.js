/** The money calculator: five sliders, five currencies, one month. */
import { $, $$, svg } from './tools.js';

const root = $('[data-report]');
// [lowest, starting value, highest, rounding step] for each currency. Sliders move evenly from small to large.
const MONEY = {
  INR: { locale: 'en-IN', budget: [5000, 30000, 1000000, 1000], click: [2, 18, 300, 1], sale: [200, 8000, 500000, 100] },
  USD: { locale: 'en-US', budget: [200, 1500, 50000, 50], click: [0.2, 2, 40, 0.1], sale: [10, 250, 20000, 5] },
  EUR: { locale: 'en-IE', budget: [200, 1500, 50000, 50], click: [0.2, 1.8, 40, 0.1], sale: [10, 230, 20000, 5] },
  GBP: { locale: 'en-GB', budget: [150, 1200, 40000, 50], click: [0.2, 1.6, 35, 0.1], sale: [10, 200, 18000, 5] },
  AED: { locale: 'en-AE', budget: [700, 5500, 180000, 100], click: [0.5, 6, 120, 0.5], sale: [40, 900, 70000, 10] },
};
const RATE = { enquire: [0.5, 4, 20, 0.5], buy: [2, 20, 80, 1] };
const inputs = Object.fromEntries($$('[data-r-in]', root).map((node) => [node.dataset.rIn, node]));
const outs = Object.fromEntries($$('[data-r-out]', root).map((node) => [node.dataset.rOut, node]));
const cells = Object.fromEntries($$('[data-r]', root).map((node) => [node.dataset.r, node]));
const select = $('[data-r-currency]', root);
const share = $('[data-r-share]', root);

let code = 'INR';
try { if (new Date().getTimezoneOffset() !== -330) code = 'USD'; } catch { /* keep rupees */ }
select.value = code;

const range = (key) => RATE[key] || MONEY[code][key];
const toValue = (key, position) => { const [low, , high, step] = range(key); return Math.max(low, Math.round(low * (high / low) ** (position / 100) / step) * step); };
const toPosition = (key, value) => { const [low, , high] = range(key); return 100 * Math.log(value / low) / Math.log(high / low); };
const money = (value, exact = false) => {
  const digits = exact && value < 100 && value % 1 ? 2 : 0;
  return new Intl.NumberFormat(MONEY[code].locale, { style: 'currency', currency: code, currencyDisplay: 'narrowSymbol', minimumFractionDigits: digits, maximumFractionDigits: digits }).format(value);
};
const whole = (value) => Math.round(value).toLocaleString(MONEY[code].locale);

const dots = $('[data-r-dots]', root);
const people = Array.from({ length: 100 }, (_, i) => { const dot = svg('circle', { cx: 5 + (i % 20) * 10, cy: 5 + Math.floor(i / 20) * 10, r: 3.4, class: 'dot' }); dots.append(dot); return dot; });

function set(key, text) {
  const node = cells[key]; if (!node || node.textContent === text) return;
  node.textContent = text;
}
function work() {
  const v = Object.fromEntries(Object.keys(inputs).map((key) => [key, toValue(key, Number(inputs[key].value))]));
  outs.budget.textContent = money(v.budget); outs.click.textContent = money(v.click, true); outs.sale.textContent = money(v.sale);
  outs.enquire.textContent = `${v.enquire} in 100`; outs.buy.textContent = `${v.buy} in 100`;
  Object.entries(inputs).forEach(([key, node]) => { node.style.setProperty('--at', `${node.value}%`); node.setAttribute('aria-valuetext', outs[key].textContent); });
  const clicks = v.budget / v.click; const enquiries = clicks * v.enquire / 100; const customers = enquiries * v.buy / 100; const sales = customers * v.sale;
  const buyers = v.enquire * v.buy / 100;
  set('clicks', whole(clicks)); set('enquiries', whole(enquiries)); set('perEnquiry', enquiries ? money(v.budget / enquiries, true) : 'n/a'); set('customers', whole(customers)); set('sales', money(sales));
  set('back', money(sales / v.budget, true)); set('unit', money(1));
  set('ask100', String(v.enquire)); set('buy100', buyers >= 10 ? String(Math.round(buyers)) : String(Number(buyers.toFixed(1))));
  people.forEach((dot, i) => dot.setAttribute('class', `dot${i < Math.round(buyers) || (i === 0 && buyers > 0.4) ? ' dot--buy' : i < Math.round(v.enquire) ? ' dot--ask' : ''}`));
  const lines = ['Hi Vednity, I tried the calculator on your website.', `Ad budget: ${money(v.budget)} a month`, `Average sale: ${money(v.sale)}`, `It suggests about ${whole(enquiries)} enquiries and ${whole(customers)} customers a month.`, 'What would it really look like for my business?'];
  share.href = `${share.href.split('?')[0]}?text=${encodeURIComponent(lines.join('\n'))}`;
}
function reset() { Object.keys(inputs).forEach((key) => { inputs[key].step = 'any'; inputs[key].value = toPosition(key, range(key)[1]); }); work(); }

Object.values(inputs).forEach((node) => {
  node.addEventListener('input', work);
  // The keyboard moves in whole notches, whatever the scale.
  node.addEventListener('keydown', (event) => {
    const move = { ArrowRight: 1.5, ArrowUp: 1.5, ArrowLeft: -1.5, ArrowDown: -1.5, PageUp: 10, PageDown: -10 }[event.key];
    if (!move) return; event.preventDefault(); node.value = Number(node.value) + move; work();
  });
});
select.addEventListener('change', () => { code = select.value; reset(); });
reset();
