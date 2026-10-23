const mongoose = require('mongoose');

const playerSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, minlength: 1, maxlength: 20 },
  isHost: { type: Boolean, default: false },
  score: { type: Number, default: 0, min: 0 },
  game: { type: mongoose.Schema.Types.ObjectId, ref: 'Game' }
}, { timestamps: true });

module.exports = mongoose.model('Player', playerSchema);
