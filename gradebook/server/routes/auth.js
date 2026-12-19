const express = require('express');
const db = require('../db');
const { verifyPassword, hashPassword, createSession, destroySession, requireAuth } = require('../auth');

const router = express.Router();
const attempts = new Map(); // ip -> {count, reset}

function limited(ip) {
  const now = Date.now();
  const a = attempts.get(ip);
  if (!a || a.reset < now) { attempts.set(ip, { count: 0, reset: now + 60000 }); return false; }
  return a.count >= 10;
}

router.post('/login', (req, res) => {
  const ip = req.ip;
  if (limited(ip)) return res.status(429).json({ error: 'too_many' });
  const { username, password } = req.body || {};
  const u = typeof username === 'string' && typeof password === 'string'
    ? db.prepare('SELECT * FROM users WHERE username = ?').get(username.trim()) : null;
  if (!u || !verifyPassword(password, u.password_hash)) {
    const a = attempts.get(ip); if (a) a.count++;
    return res.status(401).json({ error: 'invalid_credentials' });
  }
  attempts.delete(ip);
  createSession(u.id, res);
  res.json({ id: u.id, username: u.username, full_name: u.full_name, role: u.role, student_id: u.student_id, lang: u.lang });
});

router.post('/logout', (req, res) => {
  destroySession(req, res);
  res.json({ ok: true });
});

router.get('/me', requireAuth, (req, res) => res.json(req.user));

router.post('/password', requireAuth, (req, res) => {
  const { old_password, new_password } = req.body || {};
  if (typeof new_password !== 'string' || new_password.length < 6) return res.status(400).json({ error: 'password_short' });
  const u = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
  if (typeof old_password !== 'string' || !verifyPassword(old_password, u.password_hash))
    return res.status(400).json({ error: 'bad_old_password' });
  db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(hashPassword(new_password), u.id);
  res.json({ ok: true });
});

router.post('/lang', requireAuth, (req, res) => {
  const { lang } = req.body || {};
  if (!['ru', 'en', 'uz'].includes(lang)) return res.status(400).json({ error: 'invalid_data' });
  db.prepare('UPDATE users SET lang = ? WHERE id = ?').run(lang, req.user.id);
  res.json({ ok: true });
});

module.exports = router;
