const express = require('express');
const path = require('path');
const db = require('./db');
const { authMiddleware } = require('./auth');
const authRoutes = require('./routes/auth');
const journalRoutes = require('./routes/journal');
const { settingsRouter, usersRouter } = require('./routes/settings');

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '100kb' }));
app.use(authMiddleware);

// Публичные данные для страницы входа
app.get('/api/public', (req, res) => {
  const s = db.getSettings();
  res.json({ school_name: s.school_name, default_lang: s.default_lang });
});

app.use('/api/auth', authRoutes);
app.use('/api/settings', settingsRouter);
app.use('/api/users', usersRouter);
app.use('/api', journalRoutes);
app.use('/api', (req, res) => res.status(404).json({ error: 'not_found' }));

app.use(express.static(path.join(__dirname, '..', 'public')));

app.use((err, req, res, next) => {
  console.error(err);
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'invalid_data' });
  res.status(500).json({ error: 'server' });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Gradebook запущен: http://localhost:${PORT}`));
