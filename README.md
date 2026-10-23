# 💣 Doodlebomb

A real-time multiplayer drawing and guessing game. One player draws, everyone else races to guess the word before the bomb goes off.

**Live demo:** https://doodle-duel-y5h9.onrender.com/

## Features

- Create a party and share the 4-letter code with up to 7 friends
- 12 themed word packs (~2,000 words) including Anime & Manga, Movies & TV and Best of British
- Custom word lists for friend groups, shows or anything else: paste them or upload a CSV
- Drawer picks an easy, medium or hard word (auto-picked after 15 seconds); harder words score more
- Live stroke-by-stroke canvas sync with colors, brush sizes, eraser and undo
- Guessers see a letter-count hint that reveals letters as time runs out
- Near-miss guesses get a private "so close!" notice
- Faster guesses score more, and the drawer earns points for every solver
- The turn ends early once everyone has guessed, followed by a word reveal
- Players who solved the word can chat privately without spoiling it
- Host can set the number of rounds and drawing time
- Timebomb timer with a burning fuse, and a manga-style explosion when time runs out
- Sound effects for ticks, guesses, turns and explosions, generated in the browser with a mute toggle
- Refresh-safe: reloading the page puts you back where you were, and a closed tab can rejoin by entering the same name
- Players who drop out are skipped as drawer, the host role passes to someone online, and a game resumes after a server restart

## Tech stack

- **Frontend:** Next.js 14, React 18, Tailwind CSS, HTML5 Canvas, Anton + Plus Jakarta Sans
- **Backend:** Express, Socket.IO, MongoDB (Mongoose)

The frontend and backend run as a single server, so the app, API and WebSocket all share one port.

## Project structure

```
backend/
  models/       Game and Player schemas
  routes/       REST API for creating and joining games
  socket.js     Real-time game engine (turns, timers, guesses, drawing)
  words/        Themed word packs and word selection
frontend/
  server.js     Express + Socket.IO + Next.js server
  src/app/      Pages: home, lobby, game, results
  src/components/
  src/contexts/ Game state and socket connection
  src/hooks/    Canvas drawing and stroke sync
```

## Running locally

Requires Node.js 18+ and a MongoDB database (local or Atlas).

```bash
git clone https://github.com/SiddhantNegii/doodle-duel.git
cd doodle-duel
cp .env.example .env
npm run install-all
npm run dev
```

Set `MONGODB_URI` in `.env`, then open http://localhost:3001.

To run a production build:

```bash
npm run build
NODE_ENV=production npm start
```

## Deploying on Render

Create a **Web Service** from this repo with:

- **Build command:** `npm run build:render`
- **Start command:** `npm run start:render`
- **Environment:** `MONGODB_URI`, `NODE_ENV=production`

## Scoring

- A correct guess earns 50–100 points depending on how much time is left, multiplied by the word's difficulty: easy ×1, medium ×1.25, hard ×1.5.
- The drawer earns 25 points (times the same multiplier) for every player who guesses correctly.
- Guesses ignore case, spaces and punctuation, so `t rex` matches `t-rex`.

## Custom words

The host can add up to 500 words from the lobby by pasting them or uploading a `.csv` file. Put one word per line or separate them with commas. An optional second column sets the difficulty:

```csv
word,difficulty
our dog,easy
inside joke,medium
road trip 2019,hard
```

Words without a difficulty are rated by length.

## API

| Method | Route | Description |
| --- | --- | --- |
| `POST` | `/api/games` | Create a game |
| `POST` | `/api/games/:partyCode/join` | Join a game |
| `GET` | `/api/games/:partyCode` | Get game state |
| `GET` | `/api/packs` | List word packs |
| `GET` | `/health` | Health check |

## Socket events

**Client → server:** `update-settings`, `toggle-pack`, `set-custom-words`, `start-game`, `choose-word`, `send-message`, `stroke:start`, `stroke:points`, `stroke:undo`, `canvas:clear`

**Server → client:** `game:update`, `time-update`, `chat-message`, `close-guess`, `correct-guess`, `turn-ended`, `stroke:start`, `stroke:points`, `stroke:undo`, `canvas:clear`, `canvas:sync`

The server never sends the current word to players who are still guessing.

## Author

**Siddhant Negi** · [@SiddhantNegii](https://github.com/SiddhantNegii)
