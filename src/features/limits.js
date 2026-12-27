'use strict';
/** Counts things per key over a stretch of time. Kept on disk, because the host stops the app when nobody is visiting. */
const store = require('./store');

/** @param {string} file @returns {{ allow: (key: string, max: number, ms: number) => boolean, count: (key: string, ms: number) => number }} */
module.exports = function limits(file) {
  const LONGEST = 24 * 3600 * 1000;
  const read = () => {
    const now = Date.now();
    return Object.fromEntries(Object.entries(store.readJson(file, {})).map(([key, times]) => [key, times.filter((t) => now - t < LONGEST)]).filter(([, times]) => times.length));
  };
  const count = (key, ms) => (read()[key] || []).filter((t) => Date.now() - t < ms).length;
  /** Notes one more when there is room for it. */
  function allow(key, max, ms) {
    const all = read();
    const times = all[key] || [];
    if (times.filter((t) => Date.now() - t < ms).length >= max) return false;
    store.writeJson(file, { ...all, [key]: [...times, Date.now()].slice(-200) });
    return true;
  }
  return { allow, count };
};
