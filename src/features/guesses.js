'use strict';
/** Slows down password guessing. Kept on disk, because the host stops the app when nobody is visiting. */
const store = require('./store');

const WINDOW = 15 * 60 * 1000;
const EACH = 5;

/** @param {{file: string, all: number}} options `all`: wrong tries from everybody together before strangers must wait. */
module.exports = function guesses({ file, all }) {
  const read = () => {
    const now = Date.now();
    return Object.fromEntries(Object.entries(store.readJson(file, {})).map(([key, times]) => [key, times.filter((t) => now - t < WINDOW)]).filter(([, times]) => times.length));
  };
  /** Counted before the password is looked at, so many guesses sent at once cannot slip past. */
  function allow(who, known = false) {
    const now = Date.now();
    const recent = read();
    const mine = recent[who] || [];
    // A device that has signed in before keeps its own count, so a stranger's guesses cannot lock the owner out.
    const total = Object.values(recent).reduce((sum, times) => sum + times.length, 0);
    if (mine.length >= EACH || (!known && total >= all)) {
      const seconds = Math.max(5, Math.ceil((WINDOW - (now - (mine.length >= EACH ? mine[0] : now))) / 1000));
      return { ok: false, seconds };
    }
    store.writeJson(file, { ...recent, [who]: [...mine, now] });
    return { ok: true, left: EACH - mine.length - 1, seconds: Math.ceil(WINDOW / 1000) };
  }
  function forgive(who) { const recent = read(); delete recent[who]; store.writeJson(file, recent); }
  return { allow, forgive, clear: () => store.writeJson(file, {}) };
};
module.exports.words = (seconds) => { const minutes = Math.ceil(seconds / 60); return `${minutes} ${minutes === 1 ? 'minute' : 'minutes'}`; };
