'use client'

import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { io } from 'socket.io-client';
import { play } from '@/lib/sound';

const GameContext = createContext(null);
const REVEAL_FALLBACK_MS = 8000;
const SESSION_KEY = 'doodlebomb:session';
const CHAT_KEY = 'doodlebomb:chat';

export const idOf = (doc) => String(doc?._id || doc);

const storage = {
  get: (key) => {
    try { return JSON.parse(sessionStorage.getItem(key)); } catch { return null; }
  },
  set: (key, value) => {
    try { sessionStorage.setItem(key, JSON.stringify(value)); } catch {}
  },
  clear: () => {
    try { sessionStorage.removeItem(SESSION_KEY); sessionStorage.removeItem(CHAT_KEY); } catch {}
  }
};

export function GameProvider({ children }) {
  const [game, setGame] = useState(null);
  const [me, setMe] = useState(null);
  const [socket, setSocket] = useState(null);
  const [messages, setMessages] = useState([]);
  const [timer, setTimer] = useState({ left: 0, total: 0, id: 0 });
  const [reveal, setReveal] = useState(null);
  const [flash, setFlash] = useState(null);
  const [restoring, setRestoring] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const gameRef = useRef(game);
  const meRef = useRef(me);
  const messageId = useRef(0);
  const revealTimer = useRef(null);
  gameRef.current = game;
  meRef.current = me;

  useEffect(() => () => socket?.disconnect(), [socket]);

  useEffect(() => {
    if (game?.partyCode) storage.set(CHAT_KEY, { partyCode: game.partyCode, messages });
  }, [messages, game?.partyCode]);

  const addMessage = (message) =>
    setMessages(prev => [...prev, { id: ++messageId.current, kind: 'chat', ...message }].slice(-150));
  const nameOf = (id) => gameRef.current?.players.find(p => idOf(p) === id)?.name || 'Someone';

  const reset = () => {
    setGame(null);
    setMe(null);
    setSocket(null);
    setMessages([]);
    setReveal(null);
    setFlash(null);
    setTimer({ left: 0, total: 0, id: 0 });
  };

  const playForUpdate = (prev, next) => {
    if (!prev || prev.partyCode !== next.partyCode) return;
    const meId = idOf(meRef.current);
    if (prev.status === 'lobby' && next.status === 'playing') play('start');
    else if (prev.status !== 'finished' && next.status === 'finished') play('fanfare');
    else if (next.status === 'lobby' && next.players.length > prev.players.length) play('join');
    else if (
      next.status === 'playing' && next.phase === 'choosing' && idOf(next.currentDrawer) === meId &&
      (prev.phase !== 'choosing' || idOf(prev.currentDrawer) !== meId)
    ) play('yourTurn');
  };

  const connect = (partyCode, playerId) => {
    const s = io({ query: { partyCode, playerId } });
    s.on('connect', () => setError(null));
    s.on('connect_error', (err) => setError(err.message));
    s.on('action-error', ({ message }) => setError(message));
    s.on('game-gone', ({ message }) => {
      storage.clear();
      reset();
      setError(message);
    });
    s.on('game:update', (next) => {
      playForUpdate(gameRef.current, next);
      setGame(next);
      if (next.phase === 'choosing' || next.status !== 'playing') setReveal(null);
    });
    s.on('time-update', (next) => {
      setTimer(prev => ({ ...next, id: next.left > prev.left || next.total !== prev.total ? prev.id + 1 : prev.id }));
      const drawing = gameRef.current?.phase === 'drawing';
      if (drawing && next.left > 0 && next.left <= 10) play(next.left <= 3 ? 'tickUrgent' : 'tick');
    });
    s.on('chat-message', (message) => {
      addMessage(message);
      play('pop');
    });
    s.on('close-guess', ({ text }) => {
      addMessage({ kind: 'close', text: `"${text}" is so close!` });
      play('close');
    });
    s.on('correct-guess', ({ playerId: guesser, points }) => {
      const mine = guesser === idOf(meRef.current);
      play(mine ? 'youGotIt' : 'correct');
      const who = mine ? 'You' : nameOf(guesser);
      addMessage({ kind: 'correct', text: `${who} guessed it! +${points}` });
      setFlash({ playerId: guesser, points, at: Date.now() });
    });
    s.on('turn-ended', (data) => {
      play(data.reason === 'timeout' ? 'boom' : 'reveal');
      addMessage({ kind: 'turn', text: data.reason === 'timeout' ? `💥 Time's up! The word was "${data.word}"` : `The word was "${data.word}"` });
      setReveal({ ...data, at: Date.now() });
      clearTimeout(revealTimer.current);
      revealTimer.current = setTimeout(() => setReveal(null), REVEAL_FALLBACK_MS);
    });
    setSocket(s);
  };

  const join = (nextGame, player, savedMessages = []) => {
    reset();
    setGame(nextGame);
    setMe(player);
    setMessages(savedMessages);
    messageId.current = savedMessages.reduce((max, m) => Math.max(max, m.id), 0);
    storage.set(SESSION_KEY, { partyCode: nextGame.partyCode, playerId: idOf(player) });
    connect(nextGame.partyCode, idOf(player));
  };

  useEffect(() => {
    const saved = storage.get(SESSION_KEY);
    if (!saved?.partyCode || !saved.playerId) return setRestoring(false);
    fetch(`/api/games/${saved.partyCode}`)
      .then(res => (res.ok ? res.json() : Promise.reject()))
      .then(({ game: savedGame }) => {
        const player = savedGame.players.find(p => idOf(p) === saved.playerId);
        if (!player) throw new Error('missing player');
        const chat = storage.get(CHAT_KEY);
        join(savedGame, player, chat?.partyCode === savedGame.partyCode ? chat.messages : []);
      })
      .catch(() => storage.clear())
      .finally(() => setRestoring(false));
  }, []);

  const enterGame = async (url, name) => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ player: { name } })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Something went wrong');
      join(data.game, data.player);
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  const leaveGame = () => {
    storage.clear();
    reset();
  };

  const meId = idOf(me);
  const isDrawer = !!me && game?.status === 'playing' && idOf(game.currentDrawer) === meId;

  const value = {
    game,
    me,
    socket,
    messages,
    timer,
    reveal,
    flash,
    restoring,
    isLoading,
    error,
    isDrawer,
    isHost: !!me && game?.players.some(p => idOf(p) === meId && p.isHost),
    hasGuessed: !!game?.guessedPlayers?.some(e => e.playerId === meId),
    isOnline: (player) => !game?.online || game.online.includes(idOf(player)),
    createParty: (name) => enterGame('/api/games', name),
    joinParty: (name, code) => enterGame(`/api/games/${code}/join`, name),
    leaveGame,
    startGame: () => socket?.emit('start-game'),
    updateSettings: (settings) => socket?.emit('update-settings', settings),
    togglePack: (id) => socket?.emit('toggle-pack', { id }),
    setAllPacks: (selected) => socket?.emit('set-all-packs', { selected }),
    setCustomWords: (words) => socket?.emit('set-custom-words', { words }),
    chooseWord: (word) => socket?.emit('choose-word', { word }),
    sendMessage: (text) => socket?.emit('send-message', { text })
  };

  return <GameContext.Provider value={value}>{children}</GameContext.Provider>;
}

export const useGame = () => useContext(GameContext);

export const pathFor = (game, me) => {
  if (!game || !me) return '/';
  return { lobby: '/lobby', playing: '/game', finished: '/results' }[game.status] || '/';
};

export function useRouteGuard(page) {
  const { game, me, restoring } = useGame();
  const router = useRouter();
  const target = pathFor(game, me);

  useEffect(() => {
    if (!restoring && target !== page) router.replace(target);
  }, [restoring, target, page, router]);

  return !restoring && target === page;
}
