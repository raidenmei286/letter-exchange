// game.js — The Letter Exchange: screens, trading and the Owl.
// One job: run the game. The economy lives in market.js, the dictionary in
// words.js, the sounds in audio.js; this file wires them to the page.

import { HOARD } from "./words.js";
import {
  FACE_VALUE, LETTERS, DAYS, TRADES_PER_DAY, START_PURSE, JACKPOT_BONUS,
  OWL_TARGETS, openMarket, wordValue, afterSale,
} from "./market.js";
import { coinSound, buySound, rejectSound, bellSound, fanfareSound } from "./audio.js";

const $ = (id) => document.getElementById(id);
const screens = { start: $("screen-start"), play: $("screen-play"), end: $("screen-end") };

const state = {
  day: 1,
  purse: START_PURSE,
  dayStartPurse: START_PURSE,
  prices: {},
  news: null,
  rack: [], // [{ letter, paid }]
  tradesLeft: TRADES_PER_DAY,
  ticker: [],
  ledger: [], // { day, made, bestWord, target, won }
  dayBestWord: "",
  dayBestProfit: -Infinity,
  bestSale: null, // { word, value, profit }
};

function show(name) {
  for (const key of Object.keys(screens)) screens[key].classList.toggle("hidden", key !== name);
}

function owlSays(text) { $("owl-says").textContent = text; }

function rackWord() { return state.rack.map((t) => t.letter).join(""); }
function rackCost() { return state.rack.reduce((s, t) => s + t.paid, 0); }

/* ------------------------------ rendering ------------------------------ */

function renderBoard() {
  const board = $("board");
  board.innerHTML = "";
  for (const L of LETTERS) {
    const price = state.prices[L];
    const face = FACE_VALUE[L];
    const btn = document.createElement("button");
    btn.className = "tile" + (price < face ? " cheap" : price >= face * 2 && face >= 3 ? " hot" : "");
    const move = price < face
      ? `<span class="t-move down">▼ bargain</span>`
      : price > face
        ? `<span class="t-move up">▲ pricey</span>`
        : `<span class="t-move">— at face</span>`;
    btn.innerHTML = `<span class="t-face">${face}¢</span><span class="t-letter">${L}</span>` +
      `<span class="t-price">${price}¢</span>${move}`;
    btn.title = `Buy ${L} for ${price}¢ (face value ${face}¢)`;
    btn.addEventListener("click", () => buyLetter(L));
    board.appendChild(btn);
  }
}

function renderRack() {
  const rack = $("rack");
  rack.innerHTML = "";
  if (state.rack.length === 0) {
    rack.innerHTML = `<span class="empty-note">Click letters on the board — or just type — to build a word…</span>`;
  }
  state.rack.forEach((tile, i) => {
    const el = document.createElement("button");
    el.className = "rack-tile";
    el.textContent = tile.letter;
    el.title = `Return ${tile.letter} (refund ${tile.paid}¢)`;
    el.addEventListener("click", () => returnLetter(i));
    rack.appendChild(el);
  });
  const word = rackWord();
  const value = word.length >= 3 ? wordValue(word) : 0;
  const jackpot = word.length >= 8 ? JACKPOT_BONUS : 0;
  $("pv-word").textContent = word || "—";
  $("pv-value").textContent = `${value + jackpot}¢` + (jackpot ? " ★" : "");
  $("pv-cost").textContent = `${rackCost()}¢`;
  const profit = value + jackpot - rackCost();
  const pv = $("pv-profit");
  pv.textContent = word.length >= 3 ? `${profit >= 0 ? "+" : ""}${profit}¢` : "0¢";
  pv.className = word.length >= 3 ? (profit >= 0 ? "good" : "bad") : "";
  $("btn-sell").disabled = state.tradesLeft <= 0;
}

function renderTop() {
  $("stat-day").textContent = `${state.day} / ${DAYS}`;
  $("stat-purse").textContent = `${state.purse}¢`;
  $("stat-target").textContent = `${OWL_TARGETS[state.day - 1]}¢`;
  $("stat-trades").textContent = `${state.tradesLeft}`;
  $("ticker-text").textContent = state.ticker.length
    ? state.ticker.join("   +++   ")
    : "The Exchange is open. Letters are money.";
}

function renderAll() { renderBoard(); renderRack(); renderTop(); }

function setMsg(text, isError = false) {
  const el = $("rack-msg");
  el.textContent = text;
  el.classList.toggle("error", isError);
  if (isError) { el.style.animation = "none"; void el.offsetWidth; el.style.animation = ""; }
}

/* ------------------------------ trading -------------------------------- */

function buyLetter(L) {
  if (screens.play.classList.contains("hidden")) return;
  const price = state.prices[L];
  if (state.tradesLeft <= 0) { setMsg("The bell has rung — no more buying today. Sell what's on your rack, then close the day.", true); rejectSound(); return; }
  if (state.purse < price) {
    setMsg(`Not enough coin for ${L} at ${price}¢ — sell a word or return a letter.`, true);
    rejectSound();
    return;
  }
  state.purse -= price;
  state.rack.push({ letter: L, paid: price });
  buySound();
  if (price < FACE_VALUE[L]) owlSays(`${L} below face value — a bargain, well spotted.`);
  setMsg("");
  renderAll();
}

function returnLetter(index) {
  const [tile] = state.rack.splice(index, 1);
  state.purse += tile.paid;
  setMsg("");
  renderAll();
}

function clearRack() {
  while (state.rack.length) returnLetter(0);
}

function sellWord() {
  const word = rackWord();
  if (word.length < 3) { setMsg("A word needs at least 3 letters to trade.", true); rejectSound(); return; }
  if (!HOARD.has(word.toLowerCase())) {
    setMsg(`The Exchange can't trade “${word}” — it isn't a word in the Hoard. Your letters stay on the rack.`, true);
    owlSays("Invented words? Not on my Exchange.");
    rejectSound();
    return;
  }
  const cost = rackCost();
  let value = wordValue(word);
  let note = "";
  if (word.length >= 8) { value += JACKPOT_BONUS; note = ` ★ JACKPOT +${JACKPOT_BONUS}¢`; confetti(26); }
  const profit = value - cost;
  state.purse += value;
  state.tradesLeft -= 1;
  state.ticker.unshift(`${word} sold for ${value}¢ (${profit >= 0 ? "+" : ""}${profit}¢)`);
  if (profit > state.dayBestProfit) { state.dayBestProfit = profit; state.dayBestWord = word; }
  if (!state.bestSale || value > state.bestSale.value) state.bestSale = { word, value, profit };
  state.prices = afterSale(state.prices, word);
  state.rack = [];
  coinSound();
  owlSays(profit >= 15 ? "Hmph. A tidy profit. The pupil learns…" : profit >= 0 ? "A fair trade." : "Sold at a loss! Bold. Very bold.");
  setMsg(`Sold ${word} for ${value}¢ — ${profit >= 0 ? "profit" : "loss"} of ${Math.abs(profit)}¢.${note}`);
  if (state.tradesLeft <= 0) $("btn-close-day").classList.remove("hidden");
  renderAll();
}

/* ------------------------------- days ---------------------------------- */

function startDay(newsOverride = null) {
  const { prices, news } = openMarket(state.day, state.day > 1 ? state.prices : null);
  state.prices = prices;
  state.news = newsOverride ?? news;
  state.tradesLeft = TRADES_PER_DAY;
  state.rack = [];
  state.dayStartPurse = state.purse;
  state.dayBestWord = "";
  state.dayBestProfit = -Infinity;
  $("news-text").textContent = state.news.headline;
  $("btn-close-day").classList.add("hidden");
  owlSays(state.news.quip);
  setMsg(state.day === 1 ? "Buy letters below their face value, then sell the word they make." : "");
  renderAll();
}

function closeDay() {
  bellSound();
  const made = state.purse - state.dayStartPurse;
  const target = OWL_TARGETS[state.day - 1];
  const won = state.purse >= target;
  state.ledger.push({ day: state.day, made, bestWord: state.dayBestWord || "—", target, purse: state.purse, won });
  if (state.day >= DAYS) { endGame(); return; }
  state.day += 1;
  if (won) { fanfareSound(); confetti(30); }
  startDay();
}

function rankFor(purse) {
  if (purse >= OWL_TARGETS[4]) return "GRAND WORD BROKER";
  if (purse >= OWL_TARGETS[3]) return "Market Wordsmith";
  if (purse >= OWL_TARGETS[2]) return "Shrewd Speller";
  if (purse >= OWL_TARGETS[1]) return "Promising Trader";
  return "Apprentice Pawnbroker";
}

function endGame() {
  const beatOwl = state.purse >= OWL_TARGETS[DAYS - 1];
  $("end-title").textContent = beatOwl ? "YOU OUT-TRADED THE OWL!" : "THE MARKET CLOSES";
  $("end-verdict").textContent = beatOwl
    ? "Professor Hoot removes his hat. The Exchange has a new champion."
    : "The Owl keeps his perch — this week. The letters will be cheaper tomorrow.";
  $("end-purse").textContent = `${state.purse}¢`;
  $("end-rank").textContent = rankFor(state.purse);
  $("end-best").textContent = state.bestSale
    ? `${state.bestSale.word} — sold for ${state.bestSale.value}¢`
    : "no sales all week";
  $("ledger").innerHTML =
    `<tr><th>Day</th><th>Made</th><th>Best word</th><th>Purse</th><th>vs Owl ${""}</th></tr>` +
    state.ledger.map((r) =>
      `<tr><td>Day ${r.day}</td><td>${r.made >= 0 ? "+" : ""}${r.made}¢</td><td>${r.bestWord}</td>` +
      `<td>${r.purse}¢</td><td class="${r.won ? "won" : "lost"}">${r.won ? "BEAT" : "behind"} ${r.target}¢</td></tr>`).join("");
  const best = Number(localStorage.getItem("letter-exchange-best") || 0);
  if (state.purse > best) localStorage.setItem("letter-exchange-best", String(state.purse));
  show("end");
}

/* ----------------------------- confetti -------------------------------- */

function confetti(n) {
  const box = $("confetti");
  const colours = ["#e0a526", "#2e9e5b", "#b3202c", "#f7f0dc", "#4a7dd4"];
  for (let i = 0; i < n; i++) {
    const el = document.createElement("div");
    el.className = "confetto";
    el.style.left = `${Math.random() * 100}vw`;
    el.style.background = colours[i % colours.length];
    el.style.animationDuration = `${1.2 + Math.random() * 1.4}s`;
    box.appendChild(el);
    setTimeout(() => el.remove(), 3000);
  }
}

/* --------------------------- start & input ------------------------------ */

function startGame() {
  state.day = 1;
  state.purse = START_PURSE;
  state.prices = {};
  state.ticker = [];
  state.ledger = [];
  state.bestSale = null;
  show("play");
  startDay();
}

$("btn-start").addEventListener("click", startGame);
$("btn-again").addEventListener("click", startGame);
$("btn-sell").addEventListener("click", sellWord);
$("btn-clear").addEventListener("click", clearRack);
$("btn-close-day").addEventListener("click", closeDay);

document.addEventListener("keydown", (ev) => {
  if (screens.play.classList.contains("hidden")) return;
  if (/^[a-zA-Z]$/.test(ev.key)) buyLetter(ev.key.toUpperCase());
  else if (ev.key === "Backspace") { ev.preventDefault(); if (state.rack.length) returnLetter(state.rack.length - 1); }
  else if (ev.key === "Enter") sellWord();
  else if (ev.key === "Escape") clearRack();
});

const best = Number(localStorage.getItem("letter-exchange-best") || 0);
if (best > 0) $("best-line").textContent = `Your best week so far: ${best}¢`;

/* --------------------- demo states for screenshots ---------------------- */
// The same screens, seeded: #play shows a day mid-trade, #end a finished
// week. They render through the real game code, so screenshots of them are
// screenshots of the game itself.

function seedDemoPlay() {
  startGame();
  state.day = 2;
  state.purse = 148;
  state.dayStartPurse = 121;
  state.tradesLeft = 4;
  state.prices.Q = 5; state.prices.Z = 5; state.prices.X = 4; state.prices.J = 4;
  state.news = { headline: "Q & Z CRASH! The fancy letters are half price", quip: "Buy the dip, dear. BUY THE DIP." };
  $("news-text").textContent = state.news.headline;
  state.rack = ["Q", "U", "A", "R", "T", "Z"].map((letter) => ({ letter, paid: state.prices[letter] }));
  state.purse -= rackCost();
  state.ticker = ["JAZZ sold for 46¢ (+19¢)", "ECHO sold for 14¢ (+6¢)"];
  state.dayBestWord = "JAZZ";
  owlSays("Q and Z at half price… even I am tempted.");
  setMsg("QUARTZ is on your rack: it sells for 42¢ with its length bonus — and the letters cost you just 16¢.");
  renderAll();
}

function seedDemoEnd() {
  state.ledger = [
    { day: 1, made: 67, bestWord: "JAZZ", target: 120, purse: 127, won: true },
    { day: 2, made: 104, bestWord: "QUARTZ", target: 220, purse: 231, won: true },
    { day: 3, made: 96, bestWord: "JUMBO", target: 340, purse: 327, won: false },
    { day: 4, made: 158, bestWord: "OXIDE", target: 480, purse: 485, won: true },
    { day: 5, made: 227, bestWord: "JACKPOT", target: 650, purse: 712, won: true },
  ];
  state.purse = 712;
  state.bestSale = { word: "JACKPOT", value: 74, profit: 41 };
  endGame();
}

const demoState = new URLSearchParams(location.search).get("demo") || location.hash.slice(1);
if (demoState === "play") seedDemoPlay();
else if (demoState === "end") seedDemoEnd();
