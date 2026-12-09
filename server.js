'use strict';

const path = require('node:path');
const fs = require('node:fs');
const express = require('express');
const { DatabaseSync } = require('node:sqlite');

const PORT = process.env.PORT || 3000;
const DB_PATH = process.env.DB_PATH || path.join(__dirname, 'data', 'app.db');
const ADMIN_KEY = process.env.ADMIN_KEY || 'alma2027';

fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
const db = new DatabaseSync(DB_PATH);

db.exec(`
  CREATE TABLE IF NOT EXISTS rsvps (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    attending TEXT NOT NULL,
    guests INTEGER NOT NULL DEFAULT 0,
    phone TEXT,
    message TEXT,
    createdAt INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS wishes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    message TEXT NOT NULL,
    createdAt INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS scores (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    points INTEGER NOT NULL,
    createdAt INTEGER NOT NULL
  );
`);

const app = express();
app.use(express.json({ limit: '100kb' }));

function str(value, maxLen){
  if(typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}
function intInRange(value, min, max, fallback){
  const n = Number.parseInt(value, 10);
  if(Number.isNaN(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

// ---------- RSVPs ----------
app.post('/api/rsvps', (req, res) => {
  const name = str(req.body.name, 120);
  const attending = req.body.attending === 'no' ? 'no' : 'si';
  const guests = intInRange(req.body.guests, 0, 30, 0);
  const phone = str(req.body.phone, 30);
  const message = str(req.body.message, 500);
  if(!name) return res.status(400).json({ error: 'name required' });

  const stmt = db.prepare(
    'INSERT INTO rsvps (name, attending, guests, phone, message, createdAt) VALUES (?, ?, ?, ?, ?, ?)'
  );
  stmt.run(name, attending, attending === 'si' ? guests : 0, phone, message, Date.now());
  res.json({ ok: true });
});

app.get('/api/rsvps/summary', (req, res) => {
  const row = db.prepare(
    "SELECT COUNT(*) AS families, COALESCE(SUM(guests), 0) AS guests FROM rsvps WHERE attending = 'si'"
  ).get();
  res.json({ families: row.families, guests: row.guests });
});

// ---------- Wishes ----------
app.post('/api/wishes', (req, res) => {
  const name = str(req.body.name, 80);
  const message = str(req.body.message, 500);
  if(!name || !message) return res.status(400).json({ error: 'name and message required' });

  const stmt = db.prepare('INSERT INTO wishes (name, message, createdAt) VALUES (?, ?, ?)');
  stmt.run(name, message, Date.now());
  res.json({ ok: true });
});

app.get('/api/wishes', (req, res) => {
  const rows = db.prepare(
    'SELECT name, message, createdAt FROM wishes ORDER BY createdAt DESC LIMIT 100'
  ).all();
  res.json(rows);
});

// ---------- Game scores ----------
app.post('/api/scores', (req, res) => {
  const name = str(req.body.name, 60) || 'Jugador anónimo';
  const points = intInRange(req.body.points, 0, 100000, null);
  if(points === null) return res.status(400).json({ error: 'points required' });

  const stmt = db.prepare('INSERT INTO scores (name, points, createdAt) VALUES (?, ?, ?)');
  stmt.run(name, points, Date.now());
  res.json({ ok: true });
});

app.get('/api/scores', (req, res) => {
  const rows = db.prepare(
    'SELECT name, points FROM scores ORDER BY points DESC, createdAt ASC LIMIT 10'
  ).all();
  res.json(rows);
});

// ---------- Admin ----------
function adminAuth(req, res, next){
  const key = req.headers['x-admin-key'] || req.query.key;
  if(key !== ADMIN_KEY) return res.status(401).json({ error: 'unauthorized' });
  next();
}

app.get('/api/admin/rsvps', adminAuth, (req, res) => {
  const rows = db.prepare('SELECT * FROM rsvps ORDER BY createdAt DESC').all();
  res.json(rows);
});

app.delete('/api/admin/rsvps/:id', adminAuth, (req, res) => {
  const id = Number.parseInt(req.params.id, 10);
  if(Number.isNaN(id)) return res.status(400).json({ error: 'invalid id' });
  db.prepare('DELETE FROM rsvps WHERE id = ?').run(id);
  res.json({ ok: true });
});

app.get('/api/admin/wishes', adminAuth, (req, res) => {
  const rows = db.prepare('SELECT * FROM wishes ORDER BY createdAt DESC').all();
  res.json(rows);
});

app.delete('/api/admin/wishes/:id', adminAuth, (req, res) => {
  const id = Number.parseInt(req.params.id, 10);
  if(Number.isNaN(id)) return res.status(400).json({ error: 'invalid id' });
  db.prepare('DELETE FROM wishes WHERE id = ?').run(id);
  res.json({ ok: true });
});

app.get('/api/admin/scores', adminAuth, (req, res) => {
  const rows = db.prepare('SELECT * FROM scores ORDER BY points DESC, createdAt ASC').all();
  res.json(rows);
});

app.delete('/api/admin/scores/:id', adminAuth, (req, res) => {
  const id = Number.parseInt(req.params.id, 10);
  if(Number.isNaN(id)) return res.status(400).json({ error: 'invalid id' });
  db.prepare('DELETE FROM scores WHERE id = ?').run(id);
  res.json({ ok: true });
});

app.use(express.static(path.join(__dirname, 'public')));

app.listen(PORT, () => {
  console.log(`Alma's invitation server listening on port ${PORT}`);
  console.log(`Database file: ${DB_PATH}`);
});
