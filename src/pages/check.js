'use strict';
const { html, c, closing } = require('../ui/parts');
const { checkForm, scoreCard, resultActions, leadForm } = require('../ui/forms');
const { shell } = require('../ui/layout');
const schema = require('../ui/schema');

module.exports = function check() {
  const body = html`
<section class="check check--page"><div class="wrap check__grid">
  <div class="check__copy"><h1 class="mega mega--page">Check your website.</h1>
    <p class="lead">Twelve things decide whether a website brings enquiries or loses them. See yours in about ten seconds, or put a competitor beside it.</p>
    ${checkForm({ id: 'check-url', compare: true })}</div>
  <div class="check__result"><p class="print-only">Website check by Vednity. Run yours free at vednity.in/check</p>${scoreCard()}${resultActions({ auditHref: '#audit' })}</div>
</div></section>
<section class="versus" data-versus hidden><div class="wrap">
  <h2 class="huge">You against them.</h2>
  <table><thead><tr><th scope="col">Check</th><th scope="col" data-versus-you></th><th scope="col" data-versus-them></th></tr></thead><tbody data-versus-rows></tbody>
  <tfoot><tr><th scope="row">Passed</th><td data-versus-you-total></td><td data-versus-them-total></td></tr></tfoot></table>
  <p class="big versus__verdict" data-versus-verdict></p>
</div></section>
<section class="fixes" data-fixes hidden><div class="wrap">
  <h2 class="huge">Fix these, in this order.</h2><ol data-fixes-list></ol>
</div></section>
<section class="explain"><div class="wrap">
  <header class="head"><h2 class="huge">What we look at.</h2></header>
  <dl class="explain__list">${c.explainers.map((e) => html`<div><dt>${e.label}</dt><dd>${e.why}</dd></div>`)}</dl>
</div></section>
<section class="audit" id="audit"><div class="wrap audit__grid">
  <div><h2 class="huge">Then let a person look.</h2><p class="lead">A machine can read your page. It cannot tell you why a competitor gets the calls and you do not. The full audit is done by someone on our team, and it is free.</p>
    <ul class="plain">${c.auditAdds.map((a) => html`<li>${a}</li>`)}</ul></div>
  ${leadForm({ need: ['Full audit'], button: 'Request my audit' })}
</div></section>
${closing({ title: 'Rather just talk?' })}`;
  return shell({
    path: '/check',
    title: 'Free website check | Vednity',
    description: 'Type your website address and see how it does on twelve things that bring enquiries. Add a competitor to compare. Free, no sign-up, ten seconds.',
    body,
    data: [schema.trail([{ name: 'Home', path: '/' }, { name: 'Free website check', path: '/check' }])],
  });
};
