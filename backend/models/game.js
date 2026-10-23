const mongoose = require('mongoose');
const { packIds, pickChoices } = require('../words');

const { ObjectId, Mixed } = mongoose.Schema.Types;

const gameSchema = new mongoose.Schema({
  partyCode: { type: String, required: true, unique: true, uppercase: true, trim: true },
  players: [{ type: ObjectId, ref: 'Player' }],
  status: { type: String, default: 'lobby', enum: ['lobby', 'playing', 'finished'] },
  settings: {
    rounds: { type: Number, default: 3, min: 1, max: 10 },
    drawingTime: { type: Number, default: 60, min: 30, max: 180 },
    packs: { type: [String], default: () => [...packIds] }
  },
  customWords: [Mixed],
  currentRound: { type: Number, default: 0 },
  currentWord: { type: String, default: '' },
  currentDifficulty: { type: String, default: '' },
  usedWords: [String],
  currentDrawer: { type: ObjectId, ref: 'Player' },
  turnOrder: [{ type: ObjectId, ref: 'Player' }],
  guessedPlayers: [Mixed],
  phase: { type: String, default: 'choosing', enum: ['choosing', 'drawing'] },
  wordChoices: [Mixed]
}, { timestamps: true });

gameSchema.methods.publicJSON = function () {
  const { customWords, ...rest } = this.toJSON();
  return { ...rest, customWordCount: customWords.length };
};

gameSchema.methods.setupTurn = function (drawer) {
  this.currentDrawer = drawer;
  this.guessedPlayers = [];
  this.phase = 'choosing';
  this.wordChoices = pickChoices(this);
  this.currentWord = '';
  this.currentDifficulty = '';
  return this.save();
};

gameSchema.methods.startGame = function () {
  this.status = 'playing';
  this.currentRound = 1;
  this.turnOrder = [...this.players];
  return this.setupTurn(this.turnOrder[0]);
};

gameSchema.methods.nextTurn = function () {
  const order = this.turnOrder.map(String);
  const next = (order.indexOf(String(this.currentDrawer?._id || this.currentDrawer)) + 1) % order.length;
  if (next === 0 && ++this.currentRound > this.settings.rounds) {
    this.status = 'finished';
    return this.save();
  }
  return this.setupTurn(this.turnOrder[next]);
};

module.exports = mongoose.model('Game', gameSchema);
