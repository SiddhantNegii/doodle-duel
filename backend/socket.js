const Game = require('./models/game');
const Player = require('./models/player');
const { MULTIPLIER, normalize, packIds, sanitizeCustomWords } = require('./words');

const CHOOSE_TIME = 15;
const TURN_GAP = 4000;
const DRAWER_BONUS = 25;
const PRESENCE_DELAY = 2000;
const LEAVE_GRACE = 10000;

const rounds = new Map();
const recovering = new Set();

const idOf = (doc) => String(doc?._id || doc);
const playerRoom = (id) => `player:${id}`;
const findGame = (partyCode) => Game.findOne({ partyCode }).populate('players currentDrawer');
const logError = (label) => (err) => console.error(`${label}:`, err);

const isLetter = (c) => /[\p{L}\p{N}]/u.test(c);
const hintFor = (word, revealed) => [...word].map((c, i) => (isLetter(c) && !revealed.has(i) ? '_' : c)).join('');

const distance = (a, b) => {
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) {
      row[j] = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    prev = row;
  }
  return prev[b.length];
};

module.exports = (io) => {
  const isOnline = (id) => (io.sockets.adapter.rooms.get(playerRoom(idOf(id)))?.size || 0) > 0;
  const onlineIds = (game) => game.players.map(idOf).filter(isOnline);

  const insiders = (game) =>
    [game.currentDrawer, ...game.guessedPlayers.map(e => e.playerId)].filter(Boolean).map(id => playerRoom(idOf(id)));

  const views = (game) => {
    const round = rounds.get(game.partyCode);
    const full = {
      ...game.publicJSON(),
      online: onlineIds(game),
      hint: game.phase === 'drawing' && round ? hintFor(game.currentWord, round.revealed) : ''
    };
    return { full, masked: { ...full, currentWord: '', wordChoices: [] } };
  };

  async function broadcast(partyCode) {
    const game = await findGame(partyCode);
    if (!game) return null;
    const { full, masked } = views(game);
    const rooms = insiders(game);
    io.to(partyCode).except(rooms).emit('game:update', masked);
    if (rooms.length) io.to(rooms).emit('game:update', full);
    return game;
  }

  function startTimer(partyCode, total, onTick, onEnd) {
    const round = rounds.get(partyCode);
    clearInterval(round.interval);
    round.timer = { left: total, total };
    io.to(partyCode).emit('time-update', round.timer);
    round.interval = setInterval(() => {
      round.timer.left--;
      io.to(partyCode).emit('time-update', round.timer);
      onTick?.(round.timer.left);
      if (round.timer.left <= 0) {
        clearInterval(round.interval);
        onEnd().catch(logError('timer'));
      }
    }, 1000);
  }

  async function beginTurn(partyCode, advance = false) {
    clearInterval(rounds.get(partyCode)?.interval);
    let game = await Game.findOne({ partyCode });
    if (advance && game?.status === 'playing') await game.nextTurn();
    for (let skips = 0; game?.status === 'playing' && !isOnline(game.currentDrawer) && skips < game.players.length; skips++) {
      await game.nextTurn();
    }
    if (game?.status !== 'playing') {
      rounds.delete(partyCode);
      return broadcast(partyCode);
    }

    rounds.set(partyCode, { strokes: [], revealed: new Set(), drawerId: idOf(game.currentDrawer) });
    game = await broadcast(partyCode);
    io.to(partyCode).emit('canvas:clear');
    startTimer(partyCode, CHOOSE_TIME, null, () => chooseWord(partyCode, game.wordChoices[0].word));
  }

  function revealLetter(round) {
    const hidden = [...round.word].map((c, i) => i).filter(i => isLetter(round.word[i]) && !round.revealed.has(i));
    if (hidden.length > 1) round.revealed.add(hidden[Math.floor(Math.random() * hidden.length)]);
  }

  async function chooseWord(partyCode, word) {
    const round = rounds.get(partyCode);
    if (!round || round.word) return;
    const game = await Game.findOne({ partyCode });
    const choice = game?.phase === 'choosing' && game.wordChoices.find(c => c.word === word);
    if (!choice) return;

    round.word = word;
    round.multiplier = MULTIPLIER[choice.difficulty] || 1;
    game.set({ currentWord: word, currentDifficulty: choice.difficulty, wordChoices: [], phase: 'drawing', guessedPlayers: [] });
    await game.save();

    const total = game.settings.drawingTime;
    const revealAt = normalize(word).length >= 4 ? [Math.floor(total / 2), Math.floor(total / 4)] : [];
    startTimer(partyCode, total, (left) => {
      if (!revealAt.includes(left)) return;
      revealLetter(round);
      broadcast(partyCode).catch(logError('hint'));
    }, () => endTurn(partyCode, 'timeout'));
    await broadcast(partyCode);
  }

  async function endTurn(partyCode, reason) {
    const round = rounds.get(partyCode);
    if (!round || round.ended) return;
    round.ended = true;
    clearInterval(round.interval);

    const game = await findGame(partyCode);
    io.to(partyCode).emit('turn-ended', {
      word: game.currentWord,
      difficulty: game.currentDifficulty,
      drawer: game.currentDrawer?.name,
      guessed: game.guessedPlayers.length,
      reason
    });
    setTimeout(() => beginTurn(partyCode, true).catch(logError('begin-turn')), TURN_GAP);
  }

  async function handleMessage(partyCode, senderId, rawText) {
    const text = String(rawText || '').trim().slice(0, 120);
    const game = await Game.findOne({ partyCode });
    if (!text || !game) return;

    const round = rounds.get(partyCode);
    const message = { senderId, text };
    const drawerId = idOf(game.currentDrawer);
    const live = game.status === 'playing' && game.phase === 'drawing' && round?.word && !round.ended;

    if (!live) return io.to(partyCode).emit('chat-message', message);
    if (senderId === drawerId) return;
    if (game.guessedPlayers.some(e => e.playerId === senderId)) {
      return io.to(insiders(game)).emit('chat-message', { ...message, kind: 'solver' });
    }

    const guess = normalize(text);
    const word = normalize(game.currentWord);

    if (guess !== word) {
      if (word.length >= 4 && distance(guess, word) === 1) {
        io.to(playerRoom(senderId)).emit('chat-message', message);
        return io.to(playerRoom(senderId)).emit('close-guess', { text });
      }
      return io.to(partyCode).emit('chat-message', message);
    }

    const points = Math.round((50 + (50 * round.timer.left) / round.timer.total) * round.multiplier);
    const updated = await Game.findOneAndUpdate(
      { partyCode, 'guessedPlayers.playerId': { $ne: senderId } },
      { $push: { guessedPlayers: { playerId: senderId, points } } },
      { new: true }
    );
    if (!updated) return;

    await Player.findByIdAndUpdate(senderId, { $inc: { score: points } });
    await Player.findByIdAndUpdate(drawerId, { $inc: { score: Math.round(DRAWER_BONUS * round.multiplier) } });
    io.to(partyCode).emit('correct-guess', { playerId: senderId, points });
    await broadcast(partyCode);

    await endTurnIfAllGuessed(partyCode, updated);
  }

  async function endTurnIfAllGuessed(partyCode, game) {
    const solved = new Set(game.guessedPlayers.map(e => e.playerId));
    const guessers = onlineIds(game).filter(id => id !== idOf(game.currentDrawer));
    if (guessers.length && guessers.every(id => solved.has(id))) await endTurn(partyCode, 'guessed');
  }

  async function handleLeave(partyCode, playerId) {
    if (isOnline(playerId)) return;
    const game = await Game.findOne({ partyCode }).populate('players');
    if (!game) return;

    if (game.status === 'lobby') {
      const host = game.players.find(p => p.isHost);
      const next = game.players.find(p => isOnline(p));
      if (idOf(host) === playerId && next) {
        await Player.updateOne({ _id: host._id }, { isHost: false });
        await Player.updateOne({ _id: next._id }, { isHost: true });
      }
    } else if (game.status === 'playing') {
      const round = rounds.get(partyCode);
      if (round && !round.ended && round.drawerId === playerId) await endTurn(partyCode, 'drawer-left');
      else if (round?.word && !round.ended) await endTurnIfAllGuessed(partyCode, game);
    }
    await broadcast(partyCode);
  }

  async function recover(partyCode) {
    if (rounds.has(partyCode) || recovering.has(partyCode)) return;
    recovering.add(partyCode);
    try {
      const game = await Game.findOne({ partyCode });
      if (game?.status !== 'playing' || rounds.has(partyCode)) return;
      await game.setupTurn(game.currentDrawer);
      await beginTurn(partyCode);
    } finally {
      recovering.delete(partyCode);
    }
  }

  io.on('connection', async (socket) => {
    const { partyCode, playerId } = socket.handshake.query;
    if (!partyCode || !playerId) return socket.disconnect();

    socket.join([partyCode, playerRoom(playerId)]);
    socket.on('error', logError('socket'));
    socket.on('disconnect', () => {
      setTimeout(() => broadcast(partyCode).catch(logError('presence')), PRESENCE_DELAY);
      setTimeout(() => handleLeave(partyCode, playerId).catch(logError('leave')), LEAVE_GRACE);
    });

    let queue = Promise.resolve();
    const on = (event, handler) =>
      socket.on(event, (data) => Promise.resolve(handler(data || {})).catch(logError(event)));
    const onInOrder = (event, handler) =>
      socket.on(event, (data) => { queue = queue.then(() => handler(data || {})).catch(logError(event)); });
    const drawingRound = () => {
      const round = rounds.get(partyCode);
      return round?.drawerId === playerId && round.word && !round.ended ? round : null;
    };
    const asHost = async (action) => {
      const game = await Game.findOne({ partyCode }).populate('players');
      if (game?.status === 'lobby' && game.players.find(p => idOf(p) === playerId)?.isHost) await action(game);
    };

    onInOrder('update-settings', (settings) => asHost(async (game) => {
      ['rounds', 'drawingTime'].forEach(key => { if (key in settings) game.settings[key] = settings[key]; });
      await game.save();
      await broadcast(partyCode);
    }));

    onInOrder('toggle-pack', ({ id }) => asHost(async (game) => {
      if (!packIds.has(id) && !(id === 'custom' && game.customWords.length)) return;
      const removed = await Game.updateOne({ partyCode, 'settings.packs': id }, { $pull: { 'settings.packs': id } });
      if (!removed.matchedCount) {
        await Game.updateOne({ partyCode, 'settings.packs': { $ne: id } }, { $addToSet: { 'settings.packs': id } });
      }
      await broadcast(partyCode);
    }));

    onInOrder('set-all-packs', ({ selected }) => asHost(async (game) => {
      const custom = selected && game.customWords.length ? ['custom'] : [];
      game.settings.packs = selected ? [...packIds, ...custom] : [];
      await game.save();
      await broadcast(partyCode);
    }));

    onInOrder('set-custom-words', ({ words }) => asHost(async (game) => {
      game.customWords = sanitizeCustomWords(words);
      const packs = game.settings.packs.filter(id => id !== 'custom');
      if (game.customWords.length) packs.push('custom');
      game.settings.packs = packs;
      await game.save();
      await broadcast(partyCode);
    }));

    onInOrder('start-game', () => asHost(async (game) => {
      if (onlineIds(game).length < 2) return socket.emit('action-error', { message: 'At least 2 players need to be online to start.' });
      if (!game.settings.packs.length) return socket.emit('action-error', { message: 'Pick at least one word pack to start.' });
      await game.startGame();
      await beginTurn(partyCode);
    }));

    on('choose-word', ({ word }) => rounds.get(partyCode)?.drawerId === playerId && chooseWord(partyCode, word));
    on('send-message', ({ text }) => handleMessage(partyCode, playerId, text));

    on('stroke:start', ({ color, size, erase, points }) => {
      const round = drawingRound();
      if (!round || !Array.isArray(points)) return;
      const stroke = { color: String(color), size: Number(size), erase: Boolean(erase), points: points.slice(0, 500) };
      round.strokes.push(stroke);
      socket.to(partyCode).emit('stroke:start', stroke);
    });

    on('stroke:points', ({ points }) => {
      const stroke = drawingRound()?.strokes.at(-1);
      if (!stroke || !Array.isArray(points)) return;
      stroke.points.push(...points.slice(0, 500));
      socket.to(partyCode).emit('stroke:points', { points });
    });

    on('stroke:undo', () => {
      if (!drawingRound()?.strokes.pop()) return;
      socket.to(partyCode).emit('stroke:undo');
    });

    on('canvas:clear', () => {
      const round = drawingRound();
      if (!round) return;
      round.strokes = [];
      socket.to(partyCode).emit('canvas:clear');
    });

    const game = await findGame(partyCode).catch(logError('connection'));
    if (!game || !game.players.some(p => idOf(p) === playerId)) {
      socket.emit('game-gone', { message: 'That party no longer exists.' });
      return socket.disconnect();
    }

    const { full, masked } = views(game);
    socket.emit('game:update', insiders(game).includes(playerRoom(playerId)) ? full : masked);
    const round = rounds.get(partyCode);
    if (round?.timer) socket.emit('time-update', round.timer);
    if (round?.strokes.length) socket.emit('canvas:sync', round.strokes);
    broadcast(partyCode).catch(logError('presence'));
    if (game.status === 'playing' && !rounds.has(partyCode)) recover(partyCode).catch(logError('recover'));
  });
};
