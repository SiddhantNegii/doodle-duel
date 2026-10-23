const express = require('express');
const Game = require('../models/game');
const Player = require('../models/player');

const MAX_PLAYERS = 8;
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const generatePartyCode = () =>
  Array.from({ length: 4 }, () => CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]).join('');

const findGame = (partyCode) => Game.findOne({ partyCode }).populate('players currentDrawer');
const publicGame = (game) => ({ ...game.publicJSON(), currentWord: '', wordChoices: [] });

module.exports = (io) => {
  const router = express.Router();
  const isOnline = (player) => (io.sockets.adapter.rooms.get(`player:${player._id}`)?.size || 0) > 0;

  router.post('/', async (req, res) => {
    const game = new Game({ partyCode: generatePartyCode() });
    const player = await Player.create({ name: req.body.player.name, isHost: true, game: game._id });
    game.players.push(player._id);
    game.currentDrawer = player._id;
    await game.save();
    res.status(201).json({ game: publicGame(await findGame(game.partyCode)), player });
  });

  router.post('/:partyCode/join', async (req, res) => {
    const partyCode = req.params.partyCode.toUpperCase();
    const { name } = req.body.player;
    const game = await findGame(partyCode);
    if (!game) return res.status(404).json({ error: 'Game not found' });

    const existing = game.players.find(p => p.name.toLowerCase() === name.trim().toLowerCase());
    if (existing && !isOnline(existing)) return res.json({ game: publicGame(game), player: existing, rejoined: true });
    if (existing) return res.status(400).json({ error: 'Name already taken' });
    if (game.status !== 'lobby') return res.status(400).json({ error: 'Game already in progress — rejoin with your old name' });
    if (game.players.length >= MAX_PLAYERS) return res.status(400).json({ error: 'Party is full' });

    const player = await Player.create({ name, game: game._id });
    game.players.push(player._id);
    await game.save();

    const updated = publicGame(await findGame(partyCode));
    io.to(partyCode).emit('game:update', updated);
    res.json({ game: updated, player });
  });

  router.get('/:partyCode', async (req, res) => {
    const game = await findGame(req.params.partyCode.toUpperCase());
    if (!game) return res.status(404).json({ error: 'Game not found' });
    res.json({ game: publicGame(game) });
  });

  return router;
};
