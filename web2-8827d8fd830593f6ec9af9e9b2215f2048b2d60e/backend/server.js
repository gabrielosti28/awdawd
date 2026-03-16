// server.js — Entrada principal do backend Pellizzola Brothers
require('dotenv').config();
const express = require('express');
const cors    = require('cors');
const path    = require('path');

const usersRouter  = require('./routes/users');
const levelsRouter = require('./routes/levels');
const authRouter   = require('./routes/auth');

const app  = express();
const PORT = process.env.PORT || 3000;

// ── Middlewares ─────────────────────────────────────────────
app.use(cors());                          // permite chamadas do frontend
app.use(express.json());                  // parse JSON no body
app.use(express.static(path.join(__dirname, '../frontend'))); // serve o HTML/CSS/JS

// ── Rotas da API ────────────────────────────────────────────
app.use('/api/users',  usersRouter);
app.use('/api/levels', levelsRouter);
app.use('/api/auth',   authRouter);

// ── Health-check ────────────────────────────────────────────
app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));

// ── Catch-all: redireciona qualquer rota desconhecida ao index
app.get('*', (_req, res) => {
  res.sendFile(path.join(__dirname, '../frontend', 'index.html'));
});

// ── Inicia servidor ─────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`\n🎮  Pellizzola Brothers backend rodando em http://localhost:${PORT}`);
  console.log(`📋  Rotas disponíveis:`);
  console.log(`    GET  /api/health`);
  console.log(`    GET  /api/levels          — lista todos os níveis`);
  console.log(`    GET  /api/levels/featured — nível em destaque`);
  console.log(`    GET  /api/levels/:id      — nível + semelhantes`);
  console.log(`    POST /api/levels/:id/download`);
  console.log(`    POST /api/levels/:id/like`);
  console.log(`    GET  /api/users           — lista usuários`);
  console.log(`    GET  /api/users/:id       — perfil + níveis criados`);
  console.log(`    POST /api/auth/register`);
  console.log(`    POST /api/auth/login\n`);
});
