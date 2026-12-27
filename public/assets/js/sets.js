/** Which shapes stand on each set, and where. Heights are the third number: higher shapes throw their colours further. */
const one = (items, more = {}) => ({ items, lens: 23.1, look: [0.35, -0.3, 0.3], ...more });
const S = (shape, at, turn, size) => ({ shape, at, turn, size });

const service = {
  seo: one([S('lens', [-0.35, 0.35, 1.5], [10, -10, 4], 1.55), S('pin', [1.55, -0.95, 1.2], [-8, 10, -8], 1)]),
  'google-ads': one([S('coin', [-0.55, 0.45, 1.3], [12, 10, 6], 1.5), S('cursor', [0.35, 0.25, 2.1], [8, -10, 8], 1.45)]),
  'meta-ads': one([S('heart', [-0.35, 0.4, 1.4], [10, -12, -8], 1.6), S('cursor', [0.75, -0.1, 2], [8, 10, 10], 1.15)]),
  'social-media': one([S('bubble', [-0.45, 0.55, 1.4], [8, -10, 6], 1.45), S('heart', [1.25, -1.1, 1.7], [-8, 12, 10], 0.85)]),
  'video-production': one([S('clap', [-0.1, 0.1, 1.4], [10, -10, -6], 1.4), S('play', [1.4, -1.3, 1.8], [-8, 10, 0], 0.8)]),
  'youtube-growth': one([S('screen', [-0.35, 0.5, 1.4], [10, -10, 5], 1.5), S('bars', [1.25, -1, 1.8], [-6, 12, -4], 0.95)]),
  websites: one([S('window', [-0.2, 0.25, 1.25], [9, -10, -5], 1.45), S('cursor', [0.75, 0, 2], [8, 10, 8], 1.1)]),
  'web-apps': one([S('phone', [-0.7, 0, 1.4], [9, -12, 7], 1.5), S('grid', [1.05, -0.55, 1.7], [-8, 10, -7], 1)]),
  branding: one([S('tick', [-0.2, 0.15, 1.5], [10, -12, 5], 1.5), S('pencil', [1.45, -0.75, 1.5], [-8, 10, 0], 1.05)]),
};

// On wide screens the shapes stand to the right of the words; on phones they fill the space under them.
const beside = (set, shift = 2.75) => ({ ...set, items: set.items.map((it) => ({ ...it, tall: it.at, at: [it.at[0] + shift, it.at[1] + 0.1, it.at[2]] })), fit: (wide) => (wide ? { lens: 23.5, look: [0, -0.35, 0.3] } : { lens: 25.5, look: [0.5, -0.42, 0.3] }) });

const H = (shape, at, tall, turn, size, tallSize) => ({ shape, at, tall, turn, size, tallSize });
export const sets = {
  hero: {
    items: [
      H('tick', [2.55, 0.05, 1.9], [0.05, 0.05, 1.7], [10, -12, 6], 1.2, 0.86),
      H('lens', [0.75, 1.95, 1.1], [-1.6, 1.62, 1.1], [8, 10, 0], 0.95),
      H('play', [4.6, 1.75, 1.3], [1.55, 1.68, 1.2], [-10, 8, 0], 0.95, 0.95),
      H('window', [4.55, -1.6, 0.9], [1.42, -1.5, 0.85], [6, -8, -9], 0.95, 0.88),
      H('bubble', [0.95, -1.95, 1.25], [-1.5, -1.45, 1.2], [-8, -10, 7], 0.92, 0.95),
      H('cursor', [5.2, -1.5, 1.8], [1.75, -1.42, 1.6], [12, 10, 12], 0.95, 0.9),
    ],
    fit: (wide) => (wide ? { eye: [0, -2.6, 16.2], look: [0, -0.05, 0.3], lens: 22 } : { eye: [0, -2.4, 14.5], look: [0.12, -0.12, 0.3], lens: 23.5 }),
  },
  closing: beside(one([S('bubble', [-0.3, 0.45, 1.5], [8, -10, 6], 1.55), S('tick', [1.15, -1.15, 1.9], [-8, 12, 6], 0.85)])),
  about: beside(one([S('screen', [-0.75, 1, 1.2], [10, -10, 5], 1), S('window', [0.95, -0.25, 1.5], [8, 10, -7], 1), S('lens', [-0.85, -1.05, 1.9], [-8, -10, 6], 0.95)])),
  icon: { items: [{ shape: 'tick', at: [0.02, 0.2, 1.5], turn: [8, -10, 4], size: 1.75 }], lens: 27, look: [0.42, -0.35, 0.3] },
  lost: beside(one([S('lens', [0.1, 0.1, 1.7], [10, -10, 4], 1.7)])),
};
for (const [name, set] of Object.entries(service)) { sets[name] = beside(set); sets[`still-${name}`] = { ...set, lens: 26, look: [0.42, -0.55, 0.3] }; }
