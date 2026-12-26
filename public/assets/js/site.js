/* Vednity site script. No dependencies, no build step. */
(function () {
  'use strict';

  document.documentElement.classList.add('js');

  var $ = function (selector, root) { return (root || document).querySelector(selector); };
  var $$ = function (selector, root) { return Array.prototype.slice.call((root || document).querySelectorAll(selector)); };
  var inr = function (n) { return '\u20B9' + Math.round(n).toLocaleString('en-IN'); };
  var SVG_NS = 'http://www.w3.org/2000/svg';
  var MARKS = {
    pass: { label: 'Passed', d: 'M3.5 13.2c2 1.6 3.6 3.6 4.9 6C11 13 15.2 8 20.8 3.6' },
    fail: { label: 'Failed', d: 'M4.5 4.2c4.6 4.7 9.4 9.8 15 15.5M19.8 3.8C14.6 8.7 9.7 13.9 4.2 20' },
    warn: { label: 'Needs attention', d: 'M3 13.5c2.2-3.4 4.3-3.4 6 0s3.8 3.4 6 0 3.8-3.4 6 0' }
  };

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function mark(status) {
    var def = MARKS[status];
    var svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('class', 'mark mark--' + status);
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', def.label);
    var path = document.createElementNS(SVG_NS, 'path');
    path.setAttribute('d', def.d);
    path.setAttribute('fill', 'none');
    path.setAttribute('stroke', 'currentColor');
    path.setAttribute('stroke-width', '2.8');
    path.setAttribute('stroke-linecap', 'round');
    path.setAttribute('stroke-linejoin', 'round');
    svg.appendChild(path);
    return svg;
  }

  function track(name, params) {
    try {
      if (window.gtag) window.gtag('event', name, params || {});
      if (window.fbq && name === 'generate_lead') window.fbq('track', 'Lead');
    } catch (e) { /* analytics must never break the page */ }
  }

  function setBusy(button, busy) {
    if (!button) return;
    if (busy) {
      button.dataset.label = button.textContent;
      button.textContent = (button.dataset.busyLabel || 'Working') + '\u2026';
      button.disabled = true;
    } else {
      if (button.dataset.label) button.textContent = button.dataset.label;
      button.disabled = false;
    }
  }

  function postJson(url, payload) {
    return fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(payload)
    }).then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (data) {
        return { status: res.status, data: data };
      });
    });
  }

  /* ---------- Website check ---------- */

  var lastCheck = null;
  var RANK = { fail: 0, warn: 1, pass: 2 };
  var onCheckPage = /\/check\/?$/.test(window.location.pathname);
  var tidy = function (address) { return address.trim().replace(/^https?:\/\//i, '').replace(/\/+$/, ''); };
  var count = function (n, word) { return n + ' ' + word + (n === 1 ? '' : 's'); };
  var rowFor = function (result, id) { return result.rows.filter(function (r) { return r.id === id; })[0]; };

  function renderMemo(result) {
    var memo = $('[data-memo]');
    if (!memo) return;
    var list = $('[data-memo-rows]', memo);
    memo.classList.remove('memo--example');
    $('[data-memo-site]', memo).textContent = result.site;
    list.textContent = '';
    result.rows.forEach(function (row, index) {
      var li = el('li', 'memo__row memo__row--' + row.status + ' memo__row--new');
      li.style.animationDelay = (index * 55) + 'ms';
      li.appendChild(el('span', 'memo__label', row.label));
      var dots = el('span', 'memo__dots');
      dots.setAttribute('aria-hidden', 'true');
      li.appendChild(dots);
      li.appendChild(el('span', 'memo__value', row.value));
      var holder = el('span', 'memo__mark');
      holder.appendChild(mark(row.status));
      li.appendChild(holder);
      list.appendChild(li);
    });
    $('[data-memo-total]', memo).textContent = result.passed + ' of ' + result.total;
    $('[data-memo-note]', memo).textContent = result.note;
    var stamp = $('[data-memo-stamp]', memo);
    var when = new Date(result.checkedAt);
    stamp.textContent = 'Checked ' + when.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
    stamp.classList.remove('stamp--thump');
    void stamp.offsetWidth;
    stamp.style.animationDelay = (result.rows.length * 55 + 120) + 'ms';
    stamp.classList.add('stamp--thump');
    var after = $('[data-memo-after]');
    if (after) after.hidden = false;
  }

  // Two sites, line by line. A line where the other site does better is marked, because that is where to start.
  function renderVersus(result, rival) {
    var section = $('[data-versus]');
    if (!section) return;
    if (!rival) { section.hidden = true; return; }
    var body = $('[data-versus-rows]', section);
    var behind = [];
    var ahead = 0;
    var cell = function (row) {
      var td = el('td', 'versus__cell versus__cell--' + row.status);
      td.appendChild(el('span', 'versus__value', row.value));
      td.appendChild(mark(row.status));
      return td;
    };
    body.textContent = '';
    $('[data-versus-you]', section).textContent = result.site;
    $('[data-versus-them]', section).textContent = rival.site;
    result.rows.forEach(function (row) {
      var theirs = rowFor(rival, row.id);
      if (!theirs) return;
      var tr = el('tr');
      var gap = RANK[row.status] - RANK[theirs.status];
      if (gap < 0) { tr.className = 'versus__row--behind'; behind.push(row.label); }
      if (gap > 0) ahead += 1;
      var th = el('th', '', row.label);
      th.setAttribute('scope', 'row');
      tr.appendChild(th);
      tr.appendChild(cell(row));
      tr.appendChild(cell(theirs));
      body.appendChild(tr);
    });
    $('[data-versus-you-total]', section).textContent = result.passed + ' of ' + result.total;
    $('[data-versus-them-total]', section).textContent = rival.passed + ' of ' + rival.total;
    var verdict;
    if (behind.length) verdict = 'They do better on ' + count(behind.length, 'line') + ': ' + behind.join(', ') + '. Start there.';
    else if (ahead) verdict = 'You are ahead on ' + count(ahead, 'line') + ' and behind on none. Keep it that way.';
    else verdict = 'Level on every line. The difference is in what a machine cannot read.';
    $('[data-versus-verdict]', section).textContent = verdict;
    section.hidden = false;
  }

  function renderFixes(result, rival) {
    var section = $('[data-fixes]');
    if (!section) return;
    var list = $('[data-fixes-list]', section);
    var wrap = list.parentNode;
    $$('.alert', wrap).forEach(function (node) { node.remove(); });
    list.textContent = '';
    (result.alerts || []).forEach(function (text) {
      var alert = el('p', 'alert', text);
      wrap.insertBefore(alert, list);
    });
    var todo = (result.fixOrder || []).map(function (id) { return rowFor(result, id); }).filter(Boolean);
    todo.forEach(function (row) {
      var li = el('li');
      var what = el('p', 'fixes__what', row.label);
      what.appendChild(el('span', '', row.value));
      li.appendChild(what);
      li.appendChild(el('p', 'fixes__how', row.fix));
      var theirs = rival && rowFor(rival, row.id);
      if (theirs && theirs.status === 'pass') li.appendChild(el('p', 'fixes__rival', rival.site + ' already has this right.'));
      list.appendChild(li);
    });
    if (!todo.length) {
      var li = el('li');
      li.appendChild(el('p', 'fixes__what', 'Nothing urgent'));
      li.appendChild(el('p', 'fixes__how', 'The basics are in place. The full audit looks at what a machine cannot: your listing, your ads and your competitors.'));
      list.appendChild(li);
    }
    section.hidden = false;
  }

  function rememberCheck(result, rival, address, rivalAddress) {
    var query = '?url=' + encodeURIComponent(address) + (rival ? '&rival=' + encodeURIComponent(rivalAddress) : '');
    var link = window.location.origin + '/check' + query;
    lastCheck = { result: result, rival: rival, link: link };

    $$('[data-checked-site]').forEach(function (input) { input.value = result.url; });
    $$('[data-checked-score]').forEach(function (input) { input.value = result.passed + ' of ' + result.total; });
    $$('#lead-business').forEach(function (input) { if (!input.value) input.value = result.site; });
    $$('[data-audit-link]').forEach(function (anchor) {
      if (anchor.getAttribute('href').charAt(0) === '#') return;
      anchor.href = '/contact?need=' + encodeURIComponent('Full audit') +
        '&site=' + encodeURIComponent(result.url) +
        '&score=' + encodeURIComponent(result.passed + ' of ' + result.total);
    });

    // The result as a message someone can forward, with a link that runs the same check again.
    var lines = ['Website check for ' + result.site + ': ' + result.passed + ' of ' + result.total + ' passed.'];
    if (rival) lines.push(rival.site + ': ' + rival.passed + ' of ' + rival.total + ' passed.');
    var todo = (result.fixOrder || []).slice(0, 3).map(function (id) { return rowFor(result, id); }).filter(Boolean);
    if (todo.length) {
      lines.push('', 'Fix first:');
      todo.forEach(function (row, index) { lines.push((index + 1) + '. ' + row.label + ': ' + row.value); });
    }
    lines.push('', 'Full result: ' + link);
    $$('[data-share-wa]').forEach(function (anchor) { anchor.href = 'https://wa.me/?text=' + encodeURIComponent(lines.join('\n')); });
    $$('[data-compare-link]').forEach(function (anchor) { anchor.href = '/check?url=' + encodeURIComponent(address); });
    $$('[data-result-status]').forEach(function (node) { node.textContent = ''; });
    if (onCheckPage && window.history && window.history.replaceState) window.history.replaceState(null, '', '/check' + query);
  }

  function runCheck(form, address, rivalAddress) {
    var button = $('button[type="submit"]', form);
    var status = $('[data-check-status]', form);
    var memo = $('[data-memo]');
    status.textContent = '';
    status.classList.remove('checkform__status--done');
    setBusy(button, true);
    if (memo) memo.classList.add('is-busy');
    var jobs = [postJson('/api/check', { url: address })];
    if (rivalAddress) jobs.push(postJson('/api/check', { url: rivalAddress }).catch(function () { return { data: null }; }));
    return Promise.all(jobs).then(function (replies) {
      var mine = replies[0].data;
      var theirs = replies[1] ? replies[1].data : null;
      if (!mine || !mine.ok) {
        status.textContent = (mine && mine.message) || 'The check did not finish. Try again in a minute.';
        return;
      }
      var rival = theirs && theirs.ok ? theirs : null;
      renderMemo(mine);
      renderVersus(mine, rival);
      renderFixes(mine, rival);
      rememberCheck(mine, rival, tidy(address), rival ? tidy(rivalAddress) : '');
      var line = 'Checked ' + mine.site + ': ' + mine.passed + ' of ' + mine.total + ' passed.';
      if (rival) line += ' ' + rival.site + ': ' + rival.passed + ' of ' + rival.total + '.';
      else if (rivalAddress) line += ' We could not read the other website. ' + ((theirs && theirs.message) || '');
      status.classList.add('checkform__status--done');
      status.textContent = line;
      track('website_check', { passed: mine.passed, compared: rival ? 'yes' : 'no' });
      var target = rival ? $('[data-versus]') : memo;
      if (target && (rival || window.matchMedia('(max-width: 999px)').matches)) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }).catch(function () {
      status.textContent = 'We could not reach our server. Check your connection and try again.';
    }).then(function () {
      setBusy(button, false);
      if (memo) memo.classList.remove('is-busy');
    });
  }

  $$('[data-check-form]').forEach(function (form) {
    var input = $('input[name="url"]', form);
    var rivalInput = $('input[name="rival"]', form);
    var button = $('button[type="submit"]', form);
    var plainLabel = button.textContent;
    var relabel = function () {
      if (!button.disabled) button.textContent = rivalInput && rivalInput.value.trim() ? 'Compare the two' : plainLabel;
    };
    var start = function () {
      var address = input.value.trim();
      var rival = rivalInput ? rivalInput.value.trim() : '';
      if (!address) {
        $('[data-check-status]', form).textContent = 'Type your website address, for example yourbusiness.com.';
        input.focus();
        return;
      }
      if (rival && tidy(rival).toLowerCase() === tidy(address).toLowerCase()) rival = '';
      runCheck(form, address, rival);
    };
    if (rivalInput) rivalInput.addEventListener('input', relabel);
    form.addEventListener('submit', function (event) {
      event.preventDefault();
      start();
    });
    // A shared link carries the address, so the same check runs for whoever opens it.
    var query = new URLSearchParams(window.location.search);
    var preset = query.get('url');
    if (preset && onCheckPage) {
      input.value = preset.slice(0, 300);
      if (rivalInput && query.get('rival')) rivalInput.value = query.get('rival').slice(0, 300);
      relabel();
      start();
    }
  });

  $$('[data-print-result]').forEach(function (button) {
    button.addEventListener('click', function () {
      document.documentElement.classList.add('print-result');
      window.print();
    });
  });
  window.addEventListener('afterprint', function () { document.documentElement.classList.remove('print-result'); });

  $$('[data-copy-link]').forEach(function (button) {
    button.addEventListener('click', function () {
      if (!lastCheck) return;
      var note = $('[data-result-status]', button.closest('[data-memo-after]'));
      var done = function (copied) { note.textContent = copied ? 'Link copied. Anyone who opens it sees this check run again.' : lastCheck.link; };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(lastCheck.link).then(function () { done(true); }, function () { done(false); });
      } else done(false);
    });
  });

  /* ---------- Statement ---------- */

  var statementForm = $('[data-statement-form]');
  if (statementForm) {
    var out = function (key) { return $('[data-s="' + key + '"]'); };
    // Write a value and, if it changed, flash it like a line just gone over with a highlighter.
    var put = function (key, text) {
      var node = out(key);
      if (node.textContent === text) return;
      node.textContent = text;
      node.classList.remove('is-fresh');
      void node.offsetWidth;
      node.classList.add('is-fresh');
    };
    var verdict = function (back) {
      if (back < 1) return 'Losing money. We would pause this and fix the page before spending more.';
      if (back < 2) return 'Roughly break-even once costs are counted. Fix before scaling.';
      if (back < 4) return 'Healthy. Worth growing, slowly.';
      return 'Strong on paper. Check the enquiry numbers are real before celebrating.';
    };
    var recalc = function () {
      var v = {};
      $$('input[type="range"]', statementForm).forEach(function (input) { v[input.name] = Number(input.value); });
      var clicks = v.budget / v.cpc;
      var enquiries = clicks * (v.enquiry / 100);
      var customers = enquiries * (v.close / 100);
      var sales = customers * v.sale;
      var back = v.budget ? sales / v.budget : 0;
      var perEnquiry = enquiries >= 0.5 ? v.budget / enquiries : 0;

      $('[data-dial-out="budget"]').textContent = inr(v.budget);
      $('[data-dial-out="cpc"]').textContent = inr(v.cpc);
      $('[data-dial-out="enquiry"]').textContent = v.enquiry + ' in 100';
      $('[data-dial-out="close"]').textContent = v.close + ' in 100';
      $('[data-dial-out="sale"]').textContent = inr(v.sale);

      put('budget', inr(v.budget));
      put('clicks', Math.round(clicks).toLocaleString('en-IN'));
      put('enquiries', Math.round(enquiries).toLocaleString('en-IN'));
      put('perEnquiry', perEnquiry ? inr(perEnquiry) : 'n/a');
      put('customers', Math.round(customers).toLocaleString('en-IN'));
      put('sales', inr(sales));
      out('back').textContent = '\u20B9' + back.toFixed(2);
      out('verdict').textContent = verdict(back);

      var link = $('[data-statement-wa]');
      if (link) {
        var text = 'Hi Vednity, I tried the statement on your website with these numbers:\n' +
          'Monthly ad budget: ' + inr(v.budget) + '\n' +
          'Cost of one click: ' + inr(v.cpc) + '\n' +
          'Visitors who enquire: ' + v.enquiry + ' in 100\n' +
          'Enquiries that buy: ' + v.close + ' in 100\n' +
          'Average sale: ' + inr(v.sale) + '\n' +
          'Back for every \u20B91: \u20B9' + back.toFixed(2) + '\n' +
          'Can you give me a real estimate for my business?';
        link.href = link.href.split('?')[0] + '?text=' + encodeURIComponent(text);
      }
    };
    statementForm.addEventListener('input', recalc);
    statementForm.addEventListener('submit', function (event) { event.preventDefault(); });
  }

  /* ---------- Enquiry form ---------- */

  $$('[data-lead-form]').forEach(function (form) {
    var tokenField = $('[data-form-token]', form);
    var tokenAsked = false;
    var askToken = function () {
      if (tokenAsked) return;
      tokenAsked = true;
      fetch('/api/form-token', { headers: { Accept: 'application/json' } })
        .then(function (res) { return res.json(); })
        .then(function (data) { if (data && data.token) tokenField.value = data.token; })
        .catch(function () { tokenAsked = false; });
    };
    form.addEventListener('focusin', askToken);
    form.addEventListener('pointerdown', askToken);

    var query = new URLSearchParams(window.location.search);
    var wanted = query.get('need');
    var needField = $('select[name="need"]', form);
    if (wanted && needField) {
      $$('option', needField).forEach(function (option) { if (option.textContent === wanted) needField.value = option.textContent; });
    }
    // Arriving from a finished website check: carry the result into the enquiry.
    var checkedSite = query.get('site');
    if (checkedSite && !lastCheck) {
      $('[data-checked-site]', form).value = checkedSite.slice(0, 300);
      $('[data-checked-score]', form).value = (query.get('score') || '').slice(0, 20);
      var business = form.elements.business;
      if (business && !business.value) business.value = checkedSite.replace(/^https?:\/\/(www\.)?/, '').replace(/\/.*$/, '').slice(0, 140);
    }

    var showErrors = function (errors) {
      var first = null;
      $$('[data-error-for]', form).forEach(function (slot) {
        var name = slot.getAttribute('data-error-for');
        var field = form.elements[name];
        var message = (errors && errors[name]) || '';
        slot.textContent = message;
        if (field) {
          if (message) { field.setAttribute('aria-invalid', 'true'); first = first || field; } else field.removeAttribute('aria-invalid');
        }
      });
      if (first) first.focus();
    };

    form.addEventListener('submit', function (event) {
      if (!window.fetch) return;
      event.preventDefault();
      var status = $('[data-lead-status]', form);
      var button = $('button[type="submit"]', form);
      var payload = { page: window.location.pathname };
      new FormData(form).forEach(function (value, key) { payload[key] = value; });
      status.textContent = '';
      setBusy(button, true);
      postJson('/api/lead', payload).then(function (reply) {
        setBusy(button, false);
        if (reply.data && reply.data.ok) {
          track('generate_lead', { need: payload.need || '' });
          var done = el('div', 'leadform__done');
          done.setAttribute('role', 'status');
          done.tabIndex = -1;
          done.appendChild(el('h3', '', 'Enquiry sent.'));
          done.appendChild(el('p', '', 'A person will reply within ' + (reply.data.replyTime || 'one working day') + '. For a faster answer, send the same on WhatsApp.'));
          var row = el('div', 'btnrow');
          var wa = el('a', 'btn btn--ink', 'Send it on WhatsApp too');
          wa.href = reply.data.whatsapp;
          wa.rel = 'noopener';
          row.appendChild(wa);
          done.appendChild(row);
          form.replaceWith(done);
          done.focus();
          return;
        }
        if (reply.data && reply.data.errors) showErrors(reply.data.errors);
        status.textContent = (reply.data && reply.data.message) || 'That did not go through. Try again, or message us on WhatsApp.';
      }).catch(function () {
        setBusy(button, false);
        form.submit();
      });
    });
  });

  /* ---------- Floating WhatsApp button appears once the masthead has scrolled away ---------- */

  var floater = $('.wa-float');
  if (floater) {
    var toggleFloater = function () { floater.classList.toggle('is-on', window.scrollY > 480); };
    window.addEventListener('scroll', toggleFloater, { passive: true });
    toggleFloater();
  }

  /* ---------- Opening hours: say whether a call would be answered right now ---------- */

  $$('[data-hours]').forEach(function (node) {
    try {
      var days = node.getAttribute('data-days').split(',').map(Number);
      var opens = node.getAttribute('data-opens');
      var closes = node.getAttribute('data-closes');
      var parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', weekday: 'long', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date());
      var part = function (type) { return parts.filter(function (p) { return p.type === type; })[0].value; };
      var names = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
      var today = names.indexOf(part('weekday'));
      var now = part('hour') + ':' + part('minute');
      var clock = function (time) {
        var hour = Number(time.slice(0, 2));
        var minute = time.slice(3);
        return ((hour + 11) % 12 + 1) + (minute === '00' ? '' : ':' + minute) + (hour < 12 ? ' am' : ' pm');
      };
      var away = new Date().getTimezoneOffset() !== -330 ? ', India time' : '';
      var open = days.indexOf(today) !== -1 && now >= opens && now < closes;
      var text;
      if (open) text = 'Open now, until ' + clock(closes) + away;
      else if (days.indexOf(today) !== -1 && now < opens) text = 'Closed now. Opens today at ' + clock(opens) + away;
      else {
        var next = 1;
        while (next < 8 && days.indexOf((today + next) % 7) === -1) next += 1;
        text = 'Closed now. Opens ' + (next === 1 ? 'tomorrow' : names[(today + next) % 7]) + ' at ' + clock(opens) + away;
      }
      node.textContent = text;
      node.classList.add(open ? 'hours--open' : 'hours--closed');
      node.hidden = false;
    } catch (e) { /* older browsers keep the printed hours */ }
  });

  /* ---------- Cookie policy page: forget the visitor's consent choice ---------- */

  $$('[data-consent-reset]').forEach(function (button) {
    button.addEventListener('click', function () {
      try { window.localStorage.removeItem('vednity-consent'); } catch (e) { /* nothing was stored */ }
      var note = $('[data-consent-reset-status]');
      if (note) note.textContent = 'Cleared on this device.';
    });
  });

  /* ---------- Visit counting, only with consent and only if configured ---------- */

  var ga4 = ($('meta[name="vednity:ga4"]') || {}).content;
  var pixel = ($('meta[name="vednity:pixel"]') || {}).content;
  if (ga4 || pixel) {
    var KEY = 'vednity-consent';
    var read = function () { try { return window.localStorage.getItem(KEY); } catch (e) { return null; } };
    var write = function (value) { try { window.localStorage.setItem(KEY, value); } catch (e) { /* private mode */ } };
    var load = function () {
      if (ga4) {
        var s = document.createElement('script');
        s.async = true;
        s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(ga4);
        document.head.appendChild(s);
        window.dataLayer = window.dataLayer || [];
        window.gtag = function () { window.dataLayer.push(arguments); };
        window.gtag('js', new Date());
        window.gtag('config', ga4);
      }
      if (pixel) {
        var fbq = window.fbq = function () { fbq.callMethod ? fbq.callMethod.apply(fbq, arguments) : fbq.queue.push(arguments); };
        fbq.push = fbq; fbq.loaded = true; fbq.version = '2.0'; fbq.queue = [];
        var f = document.createElement('script');
        f.async = true;
        f.src = 'https://connect.facebook.net/en_US/fbevents.js';
        document.head.appendChild(f);
        fbq('init', pixel);
        fbq('track', 'PageView');
      }
    };
    var bar = $('[data-consent]');
    var choice = read();
    if (choice === 'yes') load();
    else if (choice !== 'no' && bar) {
      bar.hidden = false;
      $('[data-consent-accept]', bar).addEventListener('click', function () { write('yes'); bar.hidden = true; load(); });
      $('[data-consent-decline]', bar).addEventListener('click', function () { write('no'); bar.hidden = true; });
    }
  }
})();
