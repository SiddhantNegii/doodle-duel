const packs = require('./packs');

const DIFFICULTIES = ['easy', 'medium', 'hard'];
const MULTIPLIER = { easy: 1, medium: 1.25, hard: 1.5 };
const MAX_CUSTOM_WORDS = 500;

const split = (list) => list.split(',').map(w => w.replace(/\s+/g, ' ').trim()).filter(Boolean);
const PACKS = packs.map(pack => ({
  ...pack,
  words: DIFFICULTIES.flatMap(difficulty => split(pack[difficulty]).map(word => ({ word, difficulty })))
}));

const catalog = PACKS.map(({ id, name, emoji, words }) => ({ id, name, emoji, count: words.length }));
const packIds = new Set(PACKS.map(p => p.id));

const normalize = (text) => String(text).toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}]/gu, '');

const guessDifficulty = (word) => {
  const letters = normalize(word).length;
  if (letters >= 12) return 'hard';
  return letters <= 6 ? 'easy' : 'medium';
};

function sanitizeCustomWords(entries) {
  const seen = new Set();
  const words = [];
  for (const entry of Array.isArray(entries) ? entries : []) {
    const word = String(entry?.word ?? entry).replace(/\s+/g, ' ').trim().toLowerCase();
    const key = normalize(word);
    if (key.length < 2 || word.length > 30 || seen.has(key)) continue;
    seen.add(key);
    const difficulty = DIFFICULTIES.includes(entry?.difficulty) ? entry.difficulty : guessDifficulty(word);
    words.push({ word, difficulty });
    if (words.length >= MAX_CUSTOM_WORDS) break;
  }
  return words;
}

function poolFor(game) {
  const seen = new Set();
  const pool = [];
  const add = (entry) => {
    const key = normalize(entry.word);
    if (seen.has(key)) return;
    seen.add(key);
    pool.push(entry);
  };
  for (const id of game.settings.packs) {
    if (id === 'custom') game.customWords.forEach(add);
    else PACKS.find(p => p.id === id)?.words.forEach(add);
  }
  if (pool.length < 3) PACKS[0].words.forEach(add);
  return pool;
}

function pickChoices(game) {
  const pool = poolFor(game);
  let fresh = pool.filter(e => !game.usedWords.includes(e.word));
  if (fresh.length < 3) {
    game.usedWords = [];
    fresh = pool;
  }
  const random = (list) => list[Math.floor(Math.random() * list.length)];
  const choices = [];
  for (const difficulty of DIFFICULTIES) {
    const options = fresh.filter(e => e.difficulty === difficulty && !choices.includes(e));
    const pick = random(options.length ? options : fresh.filter(e => !choices.includes(e)));
    choices.push(pick);
  }
  game.usedWords.push(...choices.map(c => c.word));
  return choices.map(({ word, difficulty }) => ({ word, difficulty }));
}

module.exports = { catalog, packIds, normalize, sanitizeCustomWords, pickChoices, MULTIPLIER, DIFFICULTIES };
