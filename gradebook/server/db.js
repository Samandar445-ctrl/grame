const Database = require('better-sqlite3');
const fs = require('fs');
const path = require('path');
const { hashPassword } = require('./auth');

const dir = path.join(__dirname, '..', 'data');
fs.mkdirSync(dir, { recursive: true });
const db = new Database(process.env.DB_FILE || path.join(dir, 'gradebook.db'));
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

db.exec(`
CREATE TABLE IF NOT EXISTS groups (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE
);
CREATE TABLE IF NOT EXISTS students (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  full_name TEXT NOT NULL,
  group_id INTEGER NOT NULL REFERENCES groups(id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS subjects (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE
);
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT NOT NULL UNIQUE COLLATE NOCASE,
  password_hash TEXT NOT NULL,
  full_name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('admin','teacher','student')),
  student_id INTEGER REFERENCES students(id) ON DELETE SET NULL,
  lang TEXT
);
CREATE TABLE IF NOT EXISTS sessions (
  token TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS grades (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  subject_id INTEGER NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
  value INTEGER NOT NULL,
  grade_date TEXT NOT NULL,
  comment TEXT NOT NULL DEFAULT '',
  teacher_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS grade_history (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  grade_id INTEGER,
  action TEXT NOT NULL,
  student_name TEXT,
  subject_name TEXT,
  old_value INTEGER,
  new_value INTEGER,
  user_id INTEGER,
  at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_grades_student ON grades(student_id);
CREATE INDEX IF NOT EXISTS idx_grades_subject ON grades(subject_id);
CREATE INDEX IF NOT EXISTS idx_students_group ON students(group_id);
`);

const DEFAULT_SETTINGS = {
  school_name: 'Школа №1',
  grade_min: '1',
  grade_max: '5',
  default_lang: 'ru',
  allow_student_view: '1'
};

db.getSettings = function () {
  const out = { ...DEFAULT_SETTINGS };
  for (const r of db.prepare('SELECT key, value FROM settings').all()) out[r.key] = r.value;
  return out;
};

function seed() {
  const insSet = db.prepare('INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)');
  for (const [k, v] of Object.entries(DEFAULT_SETTINGS)) insSet.run(k, v);

  if (db.prepare('SELECT COUNT(*) AS c FROM users').get().c > 0) return;

  const g1 = db.prepare('INSERT INTO groups (name) VALUES (?)').run('10-A').lastInsertRowid;
  const g2 = db.prepare('INSERT INTO groups (name) VALUES (?)').run('10-B').lastInsertRowid;
  const subj = ['Математика', 'Физика', 'Литература', 'Информатика']
    .map(n => db.prepare('INSERT INTO subjects (name) VALUES (?)').run(n).lastInsertRowid);
  const names = [
    ['Иванов Иван', g1], ['Петрова Анна', g1], ['Сидоров Максим', g1],
    ['Каримова Дилноза', g2], ['Рахимов Азиз', g2], ['Смирнова Ольга', g2]
  ];
  const stIds = names.map(([n, g]) =>
    db.prepare('INSERT INTO students (full_name, group_id) VALUES (?, ?)').run(n, g).lastInsertRowid);

  const insUser = db.prepare('INSERT INTO users (username, password_hash, full_name, role, student_id, lang) VALUES (?,?,?,?,?,?)');
  insUser.run('admin', hashPassword('admin123'), 'Администратор', 'admin', null, null);
  const teacherId = insUser.run('teacher', hashPassword('teacher123'), 'Учитель Демо', 'teacher', null, null).lastInsertRowid;
  insUser.run('student', hashPassword('student123'), names[0][0], 'student', stIds[0], null);

  const insGrade = db.prepare('INSERT INTO grades (student_id, subject_id, value, grade_date, comment, teacher_id) VALUES (?,?,?,?,?,?)');
  stIds.forEach((sid, si) => subj.forEach((sj, ji) => {
    for (let k = 0; k < 4; k++) {
      const value = ((si * 7 + ji * 3 + k * 5) % 4) + 2;
      const d = new Date(Date.now() - (k * 6 + ji + si) * 86400000).toISOString().slice(0, 10);
      insGrade.run(sid, sj, value, d, '', teacherId);
    }
  }));
}

db.transaction(seed)();
db.prepare('DELETE FROM sessions WHERE expires < ?').run(Date.now());

module.exports = db;
