const express = require('express');
const db = require('../db');
const { hashPassword, requireAuth, requireRole } = require('../auth');

const settingsRouter = express.Router();
const usersRouter = express.Router();

settingsRouter.get('/', requireAuth, (req, res) => res.json(db.getSettings()));

settingsRouter.put('/', requireRole('admin'), (req, res) => {
  const b = req.body || {};
  const cur = db.getSettings();
  const name = typeof b.school_name === 'string' ? b.school_name.trim().slice(0, 100) : cur.school_name;
  const min = b.grade_min === undefined ? Number(cur.grade_min) : Number(b.grade_min);
  const max = b.grade_max === undefined ? Number(cur.grade_max) : Number(b.grade_max);
  const lang = b.default_lang === undefined ? cur.default_lang : b.default_lang;
  const view = b.allow_student_view === undefined ? cur.allow_student_view : (b.allow_student_view ? '1' : '0');
  if (!name || !Number.isInteger(min) || !Number.isInteger(max) || min < 0 || max <= min || max > 1000
      || !['ru', 'en', 'uz'].includes(lang)) return res.status(400).json({ error: 'invalid_data' });
  const up = db.prepare('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value');
  db.transaction(() => {
    up.run('school_name', name); up.run('grade_min', String(min)); up.run('grade_max', String(max));
    up.run('default_lang', lang); up.run('allow_student_view', view);
  })();
  res.json(db.getSettings());
});

const ROLES = ['admin', 'teacher', 'student'];
const USERNAME_RE = /^[a-zA-Z0-9_.-]{3,32}$/;

usersRouter.use(requireRole('admin'));

usersRouter.get('/', (req, res) => {
  res.json(db.prepare(`
    SELECT u.id, u.username, u.full_name, u.role, u.student_id, s.full_name AS student_name
    FROM users u LEFT JOIN students s ON s.id = u.student_id ORDER BY u.id`).all());
});

function studentIdOf(v, role) {
  if (role !== 'student' || v === '' || v === null || v === undefined) return null;
  const n = Number(v);
  return Number.isInteger(n) && db.prepare('SELECT 1 FROM students WHERE id = ?').get(n) ? n : undefined;
}

usersRouter.post('/', (req, res) => {
  const { username, password, full_name, role } = req.body || {};
  const sid = studentIdOf(req.body && req.body.student_id, role);
  if (typeof username !== 'string' || !USERNAME_RE.test(username) || typeof full_name !== 'string' || !full_name.trim()
      || !ROLES.includes(role) || sid === undefined) return res.status(400).json({ error: 'invalid_data' });
  if (typeof password !== 'string' || password.length < 6) return res.status(400).json({ error: 'password_short' });
  try {
    const id = db.prepare('INSERT INTO users (username, password_hash, full_name, role, student_id) VALUES (?,?,?,?,?)')
      .run(username, hashPassword(password), full_name.trim().slice(0, 100), role, sid).lastInsertRowid;
    res.json({ id });
  } catch (e) {
    if (String(e.code).startsWith('SQLITE_CONSTRAINT')) return res.status(409).json({ error: 'exists' });
    throw e;
  }
});

usersRouter.put('/:id', (req, res) => {
  const id = Number(req.params.id);
  const u = db.prepare('SELECT * FROM users WHERE id = ?').get(id);
  if (!u) return res.status(404).json({ error: 'not_found' });
  const { username, password, full_name, role } = req.body || {};
  const sid = studentIdOf(req.body && req.body.student_id, role);
  if (typeof username !== 'string' || !USERNAME_RE.test(username) || typeof full_name !== 'string' || !full_name.trim()
      || !ROLES.includes(role) || sid === undefined) return res.status(400).json({ error: 'invalid_data' });
  if (id === req.user.id && role !== u.role) return res.status(400).json({ error: 'self' });
  if (password && (typeof password !== 'string' || password.length < 6)) return res.status(400).json({ error: 'password_short' });
  try {
    db.transaction(() => {
      db.prepare('UPDATE users SET username=?, full_name=?, role=?, student_id=? WHERE id=?')
        .run(username, full_name.trim().slice(0, 100), role, sid, id);
      if (password) {
        db.prepare('UPDATE users SET password_hash=? WHERE id=?').run(hashPassword(password), id);
        if (id !== req.user.id) db.prepare('DELETE FROM sessions WHERE user_id = ?').run(id);
      }
    })();
    res.json({ ok: true });
  } catch (e) {
    if (String(e.code).startsWith('SQLITE_CONSTRAINT')) return res.status(409).json({ error: 'exists' });
    throw e;
  }
});

usersRouter.delete('/:id', (req, res) => {
  const id = Number(req.params.id);
  if (id === req.user.id) return res.status(400).json({ error: 'self' });
  const r = db.prepare('DELETE FROM users WHERE id = ?').run(id);
  if (!r.changes) return res.status(404).json({ error: 'not_found' });
  res.json({ ok: true });
});

module.exports = { settingsRouter, usersRouter };
