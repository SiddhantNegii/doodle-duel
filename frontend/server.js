require('dotenv').config()
const express = require('express')
const http = require('http')
const next = require('next')
const { Server } = require('socket.io')
const mongoose = require('../backend/node_modules/mongoose')
const gamesRouter = require('../backend/routes/games')
const gameSocket = require('../backend/socket')
const { catalog } = require('../backend/words')

const app = express()
const server = http.createServer(app)
const io = new Server(server, { connectionStateRecovery: { maxDisconnectionDuration: 2 * 60 * 1000 } })

gameSocket(io)
app.use(express.json())
app.use('/api/games', gamesRouter(io))
app.get('/api/packs', (req, res) => res.json(catalog))
app.get('/health', (req, res) => res.json({ status: 'healthy', db: mongoose.connection.readyState, sockets: io.engine.clientsCount }))

async function start() {
  if (!process.env.MONGODB_URI) throw new Error('Missing MONGODB_URI environment variable')
  await mongoose.connect(process.env.MONGODB_URI)

  const nextApp = next({ dev: process.env.NODE_ENV !== 'production', dir: __dirname })
  await nextApp.prepare()
  const handle = nextApp.getRequestHandler()
  app.use((req, res) => handle(req, res))
  app.use((err, req, res, _next) => {
    console.error(err)
    res.status(500).json({ error: 'Internal server error' })
  })

  const port = Number(process.env.PORT) || 3001
  server.listen(port, () => console.log(`Doodlebomb running on http://localhost:${port}`))
}

start().catch((err) => {
  console.error('Failed to start server:', err)
  process.exit(1)
})
