// market.js — the economy of The Letter Exchange.
// One job: letter prices, face values, market news and the day's trading rules.
// The game UI (game.js) asks this module what things cost and what words fetch.

// What a letter is WORTH when sold inside a word. Fixed forever: this is the
// "face value" printed on every tile, modelled on letter rarity in English.
export const FACE_VALUE = {
  A: 1, B: 3, C: 3, D: 2, E: 1, F: 4, G: 2, H: 4, I: 1, J: 8, K: 5, L: 1, M: 3,
  N: 1, O: 1, P: 3, Q: 10, R: 1, S: 1, T: 1, U: 1, V: 4, W: 4, X: 8, Y: 4, Z: 10,
};

export const LETTERS = Object.keys(FACE_VALUE);
export const DAYS = 5;
export const TRADES_PER_DAY = 6;
export const START_PURSE = 60;
export const JACKPOT_BONUS = 25; // extra for selling a word of 8+ letters
export const OWL_TARGETS = [120, 220, 340, 480, 650]; // purse to beat, per day

const VOWELS = new Set(["A", "E", "I", "O", "U"]);

function clampPrice(n) {
  return Math.max(1, Math.min(30, Math.round(n)));
}

// One day's market news: a headline, the owl's quip, and a price effect.
const NEWS_POOL = [
  {
    headline: "VOWEL SHORTAGE! Vowels cost double today",
    quip: "Hoot! Everyone needs vowels. Everyone.",
    apply: (p) => { for (const L of LETTERS) if (VOWELS.has(L)) p[L] = clampPrice(p[L] * 2); },
  },
  {
    headline: "Q & Z CRASH! The fancy letters are half price",
    quip: "Buy the dip, dear. BUY THE DIP.",
    apply: (p) => { p.Q = clampPrice(p.Q / 2); p.Z = clampPrice(p.Z / 2); p.X = clampPrice(p.X / 2); p.J = clampPrice(p.J / 2); },
  },
  {
    headline: "S IS SOARING! Every plural needs one",
    quip: "Sssssuch a lovely letter. Sssso profitable.",
    apply: (p) => { p.S = clampPrice(p.S * 3); p.T = clampPrice(p.T * 2); },
  },
  {
    headline: "ALPHABET SOUP DAY! Every letter 30% off",
    quip: "A sale! My favourite kind of chaos.",
    apply: (p) => { for (const L of LETTERS) p[L] = clampPrice(p[L] * 0.7); },
  },
  {
    headline: "CONSONANT GLUT! Consonants marked down",
    quip: "Too many crunchy letters, not enough buyers.",
    apply: (p) => { for (const L of LETTERS) if (!VOWELS.has(L)) p[L] = clampPrice(p[L] * 0.75); },
  },
  {
    headline: "CALM MARKET. Prices sit near face value",
    quip: "No storms today. Skill decides it, then.",
    apply: (p) => { for (const L of LETTERS) p[L] = clampPrice(FACE_VALUE[L] + (Math.random() < 0.5 ? 0 : 1)); },
  },
];

// Open a new day: prices random-walk away from yesterday's close, then the
// day's news lands on top. Day 1 opens at face value with a little noise.
export function openMarket(dayIndex, previousPrices) {
  const prices = {};
  for (const L of LETTERS) {
    const base = previousPrices ? previousPrices[L] : FACE_VALUE[L];
    const walk = 1 + (Math.random() * 0.9 - 0.45); // ±45%
    prices[L] = clampPrice(base * walk + (Math.random() * 2 - 1));
  }
  const news = NEWS_POOL[Math.floor(Math.random() * NEWS_POOL.length)];
  news.apply(prices);
  return { prices, news };
}

// What a word fetches when sold: the sum of its letters' FACE values, grown
// by a length bonus (longer words are rarer, so the Exchange pays up).
export function wordValue(word) {
  const letters = word.toUpperCase().split("");
  const face = letters.reduce((sum, L) => sum + (FACE_VALUE[L] ?? 0), 0);
  const bonus = 1 + 0.25 * Math.max(0, letters.length - 3);
  return Math.round(face * bonus);
}

// After a sale, the letters you sold get pricier (demand!) and every other
// letter drifts a little cheaper. Returns a fresh prices object.
export function afterSale(prices, soldWord) {
  const next = { ...prices };
  const sold = new Set(soldWord.toUpperCase().split(""));
  for (const L of LETTERS) {
    next[L] = sold.has(L) ? clampPrice(next[L] * 1.2 + 0.5) : clampPrice(next[L] * 0.95);
  }
  return next;
}
