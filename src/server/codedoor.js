'use strict';
/**
 * The step where someone types the code we emailed, the same for clients and for the owner. The ticket is in
 * a cookie, so the page can be left for the mail app and opened again.
 */
const codes = require('../features/codes');
const mail = require('../features/mail');
const { cookies, page, go, guard, small, wantsJson, yes, no, hold } = require('./private');
const { codePage, codePart } = require('../ui/door');

/**
 * @param {object} o
 * @param {string} o.root      '/account' or '/admin'
 * @param {string} o.cookie    the cookie that holds the ticket
 * @param {string[]} o.kinds   the codes this door takes
 * @param {(ticket: string, typed: string, req: object) => object} o.finish  tries the code
 * @param {(req: object, res: object, result: object) => Promise<object>} o.enter  signs the person in; answers with the words to show
 * @param {(message: string) => string} o.signIn  the sign-in page with a message, for when the code is no use any more
 * @param {(req: object) => boolean} o.isIn  signed in already?
 */
module.exports = function codeDoor(router, { root, cookie, kinds, finish, enter, signIn, isIn, frame }) {
  const ticket = (req) => cookies(req)[cookie];
  const state = (id, more = {}) => { const now = codes.look(id, kinds); return now ? { ...now, root, frame, from: mail.from(), ...more } : null; };
  const over = (req, res, message) => { hold(res, cookie, null); return wantsJson(req) ? res.status(410).json({ ok: false, gone: true, message }) : page(res, signIn(message), 410); };

  router.get('/code', (req, res) => { if (isIn(req)) return go(res, root); const now = state(ticket(req)); return now ? page(res, codePage(now)) : go(res, `${root}/login`); });
  router.post('/code', small, guard(async (req, res) => {
    const id = ticket(req);
    const result = await finish(id, req.body.code, req);
    if (result.gone) return over(req, res, result.message);
    if (!result.ok) return no(req, res, { ...result, field: 'code' }, () => codePage(state(id, { error: result.message })));
    hold(res, cookie, null);
    return yes(req, res, root, await enter(req, res, result));
  }));
  router.post('/code/again', small, guard(async (req, res) => {
    const id = ticket(req);
    const result = await codes.again(id, kinds);
    const now = state(id);
    if (!now) return over(req, res, result.message);
    const words = result.ok ? 'Sent again. Use the newest email.' : result.message;
    if (result.ok) hold(res, cookie, id, codes.LIFE);
    if (wantsJson(req)) return res.status(result.ok ? 200 : 422).json({ ok: Boolean(result.ok), message: words, wait: now.wait, more: now.more });
    return page(res, codePage({ ...now, ...(result.ok ? { note: words } : { error: words }) }), result.ok ? 200 : 422);
  }));
  router.post('/code/stop', small, (req, res) => {
    const now = codes.look(ticket(req), kinds);
    codes.drop(ticket(req), kinds); hold(res, cookie, null);
    go(res, `${root}/${now && now.kind === 'join' ? 'join' : 'login'}`);
  });

  /** A code is on its way: the open page swaps its card for this step, and a browser without JavaScript gets it as a page. */
  return function toCode(req, res, id) {
    hold(res, cookie, id, codes.LIFE);
    return wantsJson(req) ? res.json({ ok: true, at: `${root}/code`, card: codePart(state(id)) }) : go(res, `${root}/code`);
  };
};
