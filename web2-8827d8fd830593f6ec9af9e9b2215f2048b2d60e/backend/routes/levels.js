// routes/levels.js
const express = require('express');
const router  = express.Router();
const { getPool, sql } = require('../db');

// ── GET /api/levels ─────────────────────────────────────────
// Lista todos os níveis com dados do autor
router.get('/', async (req, res) => {
  const search = req.query.q || '';
  try {
    const pool = await getPool();
    const result = await pool.request()
      .input('search', sql.VarChar(200), `%${search}%`)
      .query(`
        SELECT l.id, l.name, l.description, l.downloads, l.likes,
               u.id   AS author_id,
               u.username AS author_name
        FROM dbo.levels l
        INNER JOIN dbo.users u ON u.id = l.author
        WHERE l.name LIKE @search
           OR l.description LIKE @search
        ORDER BY l.downloads DESC, l.likes DESC
      `);
    res.json(result.recordset);
  } catch (err) {
    console.error('[GET /levels]', err);
    res.status(500).json({ error: 'Erro interno do servidor' });
  }
});

// ── GET /api/levels/featured ────────────────────────────────
// Retorna o nível com mais downloads (destaque da home)
router.get('/featured', async (req, res) => {
  try {
    const pool = await getPool();
    const result = await pool.request().query(`
      SELECT TOP 1
             l.id, l.name, l.description, l.downloads, l.likes,
             u.id AS author_id, u.username AS author_name
      FROM dbo.levels l
      INNER JOIN dbo.users u ON u.id = l.author
      ORDER BY l.downloads DESC, l.likes DESC
    `);
    if (result.recordset.length === 0)
      return res.status(404).json({ error: 'Nenhum nível cadastrado' });
    res.json(result.recordset[0]);
  } catch (err) {
    console.error('[GET /levels/featured]', err);
    res.status(500).json({ error: 'Erro interno do servidor' });
  }
});

// ── GET /api/levels/:id ─────────────────────────────────────
// Retorna dados completos de um nível + níveis semelhantes
router.get('/:id', async (req, res) => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) return res.status(400).json({ error: 'ID inválido' });

  try {
    const pool = await getPool();

    // Dados do nível
    const levelResult = await pool.request()
      .input('id', sql.Int, id)
      .query(`
        SELECT l.id, l.name, l.description, l.downloads, l.likes,
               u.id   AS author_id,
               u.username AS author_name,
               u.bio  AS author_bio
        FROM dbo.levels l
        INNER JOIN dbo.users u ON u.id = l.author
        WHERE l.id = @id
      `);

    if (levelResult.recordset.length === 0)
      return res.status(404).json({ error: 'Nível não encontrado' });

    const level = levelResult.recordset[0];

    // Níveis semelhantes (mesmo autor ou top downloads, exceto o atual)
    const similarResult = await pool.request()
      .input('id',     sql.Int, id)
      .input('author', sql.Int, level.author_id)
      .query(`
        SELECT TOP 3
               l.id, l.name, l.description, l.downloads, l.likes,
               u.username AS author_name
        FROM dbo.levels l
        INNER JOIN dbo.users u ON u.id = l.author
        WHERE l.id <> @id
        ORDER BY
          CASE WHEN l.author = @author THEN 0 ELSE 1 END,
          l.downloads DESC
      `);

    level.similar = similarResult.recordset;
    res.json(level);

  } catch (err) {
    console.error('[GET /levels/:id]', err);
    res.status(500).json({ error: 'Erro interno do servidor' });
  }
});

// ── POST /api/levels ────────────────────────────────────────
// Cria um novo nível
router.post('/', async (req, res) => {
  const { name, description, author, file_id } = req.body;
  if (!name || !author || !file_id)
    return res.status(400).json({ error: 'name, author e file_id são obrigatórios' });

  try {
    const pool = await getPool();
    const result = await pool.request()
      .input('name',        sql.VarChar(200),  name)
      .input('description', sql.VarChar(1000), description || null)
      .input('author',      sql.Int,           author)
      .input('file_id',     sql.Int,           file_id)
      .query(`
        INSERT INTO dbo.levels (name, description, author, file_id)
        OUTPUT INSERTED.id, INSERTED.name, INSERTED.description,
               INSERTED.downloads, INSERTED.likes
        VALUES (@name, @description, @author, @file_id)
      `);
    res.status(201).json(result.recordset[0]);
  } catch (err) {
    console.error('[POST /levels]', err);
    res.status(500).json({ error: 'Erro interno do servidor' });
  }
});

// ── POST /api/levels/:id/download ──────────────────────────
// Incrementa o contador de downloads
router.post('/:id/download', async (req, res) => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) return res.status(400).json({ error: 'ID inválido' });

  try {
    const pool = await getPool();
    await pool.request()
      .input('id', sql.Int, id)
      .query(`UPDATE dbo.levels SET downloads = downloads + 1 WHERE id = @id`);
    res.json({ ok: true });
  } catch (err) {
    console.error('[POST /levels/:id/download]', err);
    res.status(500).json({ error: 'Erro interno do servidor' });
  }
});

// ── POST /api/levels/:id/like ───────────────────────────────
// Incrementa o contador de curtidas
router.post('/:id/like', async (req, res) => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) return res.status(400).json({ error: 'ID inválido' });

  try {
    const pool = await getPool();
    await pool.request()
      .input('id', sql.Int, id)
      .query(`UPDATE dbo.levels SET likes = likes + 1 WHERE id = @id`);
    res.json({ ok: true });
  } catch (err) {
    console.error('[POST /levels/:id/like]', err);
    res.status(500).json({ error: 'Erro interno do servidor' });
  }
});

module.exports = router;
