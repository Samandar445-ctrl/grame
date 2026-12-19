const express = require('express');
const db = require('../db');
const { hashPassword, requireAuth, requireRole } = require('../auth');

const router = express.Router();
router.use(requireAuth);
const staff = requireRole('admin', 'teacher');

const bad = (res, code = 'invalid_data', status = 400) => res.status(status).json({ error: code });
const str = (v, max = 100) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const int = v => {
  if (v === '' || v === null || v === undefined) return null;
  const n = Number(v);
  return Number.isInteger(n) ? n : null;
};
const isUnique = e => String(e.code || '').startsWith('SQLITE_CONSTRAINT');
const today = () => new Date().toISOString().slice(0, 10);
const validDate = s => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(Date.parse(s));

/* ---------- Группы ---------- */
router.get('/groups', (req, res) => {
  res.json(db.prepare(`SELECT g.id, g.name, (SELECT COUNT(*) FROM students s WHERE s.group_id = g.id) AS students_count
                       FROM groups g ORDER BY g.name`).all());
});

router.post('/groups', staff, (req, res) => {
  const name = str(req.body.name, 50);
  if (!name) return bad(res);
  try { res.json({ id: db.prepare('INSERT INTO groups (name) VALUES (?)').run(name).lastInsertRowid }); }
  catch (e) { if (isUnique(e)) return bad(res, 'exists', 409); throw e; }
});

router.put('/groups/:id', staff, (req, res) => {
  const name = str(req.body.name, 50);
  if (!name) return bad(res);
  try {
    const r = db.prepare('UPDATE groups SET name = ? WHERE id = ?').run(name, Number(req.params.id));
    if (!r.changes) return bad(res, 'not_found', 404);
    res.json({ ok: true });
  } catch (e) { if (isUnique(e)) return bad(res, 'exists', 409); throw e; }
});

router.delete('/groups/:id', staff, (req, res) => {
  const r = db.prepare('DELETE FROM groups WHERE id = ?').run(Number(req.params.id));
  if (!r.changes) return bad(res, 'not_found', 404);
  res.json({ ok: true });
});

/* ---------- Предметы ---------- */
router.get('/subjects', (req, res) => res.json(db.prepare('SELECT id, name FROM subjects ORDER BY name').all()));

router.post('/subjects', staff, (req, res) => {
  const name = str(req.body.name, 80);
  if (!name) return bad(res);
  try { res.json({ id: db.prepare('INSERT INTO subjects (name) VALUES (?)').run(name).lastInsertRowid }); }
  catch (e) { if (isUnique(e)) return bad(res, 'exists', 409); throw e; }
});

router.put('/subjects/:id', staff, (req, res) => {
  const name = str(req.body.name, 80);
  if (!name) return bad(res);
  try {
    const r = db.prepare('UPDATE subjects SET name = ? WHERE id = ?').run(name, Number(req.params.id));
    if (!r.changes) return bad(res, 'not_found', 404);
    res.json({ ok: true });
  } catch (e) { if (isUnique(e)) return bad(res, 'exists', 409); throw e; }
});

router.delete('/subjects/:id', staff, (req, res) => {
  const r = db.prepare('DELETE FROM subjects WHERE id = ?').run(Number(req.params.id));
  if (!r.changes) return bad(res, 'not_found', 404);
  res.json({ ok: true });
});

/* ---------- Студенты ---------- */
router.get('/students', (req, res) => {
  if (req.user.role === 'student') {
    return res.json(db.prepare('SELECT id, full_name, group_id FROM students WHERE id = ?').all(req.user.student_id || 0));
  }
  const gid = int(req.query.group_id);
  const rows = gid
    ? db.prepare('SELECT id, full_name, group_id FROM students WHERE group_id = ? ORDER BY full_name').all(gid)
    : db.prepare('SELECT id, full_name, group_id FROM students ORDER BY full_name').all();
  res.json(rows);
});

router.post('/students', staff, (req, res) => {
  const full_name = str(req.body.full_name);
  const group_id = int(req.body.group_id);
  const username = str(req.body.username, 32);
  const password = typeof req.body.password === 'string' ? req.body.password : '';
  if (!full_name || !group_id || !db.prepare('SELECT 1 FROM groups WHERE id = ?').get(group_id)) return bad(res);
  if (username) {
    if (!/^[a-zA-Z0-9_.-]{3,32}$/.test(username)) return bad(res);
    if (password.length < 6) return bad(res, 'password_short');
  }
  try {
    const id = db.transaction(() => {
      const sid = db.prepare('INSERT INTO students (full_name, group_id) VALUES (?, ?)').run(full_name, group_id).lastInsertRowid;
      if (username) {
        db.prepare('INSERT INTO users (username, password_hash, full_name, role, student_id) VALUES (?,?,?,?,?)')
          .run(username, hashPassword(password), full_name, 'student', sid);
      }
      return sid;
    })();
    res.json({ id });
  } catch (e) { if (isUnique(e)) return bad(res, 'exists', 409); throw e; }
});

router.put('/students/:id', staff, (req, res) => {
  const full_name = str(req.body.full_name);
  const group_id = int(req.body.group_id);
  if (!full_name || !group_id || !db.prepare('SELECT 1 FROM groups WHERE id = ?').get(group_id)) return bad(res);
  const r = db.prepare('UPDATE students SET full_name = ?, group_id = ? WHERE id = ?').run(full_name, group_id, Number(req.params.id));
  if (!r.changes) return bad(res, 'not_found', 404);
  res.json({ ok: true });
});

router.delete('/students/:id', staff, (req, res) => {
  const r = db.prepare('DELETE FROM students WHERE id = ?').run(Number(req.params.id));
  if (!r.changes) return bad(res, 'not_found', 404);
  res.json({ ok: true });
});

/* ---------- Оценки ---------- */
function logHistory(action, gradeId, studentId, subjectId, oldV, newV, userId) {
  const st = db.prepare('SELECT full_name FROM students WHERE id = ?').get(studentId);
  const sj = db.prepare('SELECT name FROM subjects WHERE id = ?').get(subjectId);
  db.prepare(`INSERT INTO grade_history (grade_id, action, student_name, subject_name, old_value, new_value, user_id)
              VALUES (?,?,?,?,?,?,?)`).run(gradeId, action, st ? st.full_name : null, sj ? sj.name : null, oldV, newV, userId);
}

function checkValue(v) {
  const s = db.getSettings();
  const n = int(v);
  if (n === null) return { error: 'invalid_data' };
  if (n < Number(s.grade_min) || n > Number(s.grade_max)) return { error: 'grade_range' };
  return { value: n };
}

router.get('/grades', (req, res) => {
  const where = []; const args = [];
  if (req.user.role === 'student') {
    if (db.getSettings().allow_student_view !== '1') return bad(res, 'view_disabled', 403);
    where.push('g.student_id = ?'); args.push(req.user.student_id || 0);
  } else {
    const gid = int(req.query.group_id), sj = int(req.query.subject_id), st = int(req.query.student_id);
    if (gid) { where.push('s.group_id = ?'); args.push(gid); }
    if (sj) { where.push('g.subject_id = ?'); args.push(sj); }
    if (st) { where.push('g.student_id = ?'); args.push(st); }
  }
  const sql = `SELECT g.id, g.student_id, g.subject_id, g.value, g.grade_date, g.comment
               FROM grades g JOIN students s ON s.id = g.student_id
               ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
               ORDER BY g.grade_date, g.id`;
  res.json(db.prepare(sql).all(...args));
});

router.post('/grades', staff, (req, res) => {
  const student_id = int(req.body.student_id), subject_id = int(req.body.subject_id);
  const chk = checkValue(req.body.value);
  const date = req.body.grade_date || today();
  const comment = str(req.body.comment, 300);
  if (!student_id || !subject_id || !validDate(date)) return bad(res);
  if (chk.error) return bad(res, chk.error);
  if (!db.prepare('SELECT 1 FROM students WHERE id = ?').get(student_id) || !db.prepare('SELECT 1 FROM subjects WHERE id = ?').get(subject_id)) return bad(res, 'not_found', 404);
  const id = db.transaction(() => {
    const gid = db.prepare('INSERT INTO grades (student_id, subject_id, value, grade_date, comment, teacher_id) VALUES (?,?,?,?,?,?)')
      .run(student_id, subject_id, chk.value, date, comment, req.user.id).lastInsertRowid;
    logHistory('create', gid, student_id, subject_id, null, chk.value, req.user.id);
    return gid;
  })();
  res.json({ id });
});

router.put('/grades/:id', staff, (req, res) => {
  const g = db.prepare('SELECT * FROM grades WHERE id = ?').get(Number(req.params.id));
  if (!g) return bad(res, 'not_found', 404);
  const chk = checkValue(req.body.value);
  const date = req.body.grade_date || g.grade_date;
  const comment = str(req.body.comment, 300);
  if (chk.error) return bad(res, chk.error);
  if (!validDate(date)) return bad(res);
  db.transaction(() => {
    db.prepare('UPDATE grades SET value = ?, grade_date = ?, comment = ?, teacher_id = ? WHERE id = ?')
      .run(chk.value, date, comment, req.user.id, g.id);
    logHistory('update', g.id, g.student_id, g.subject_id, g.value, chk.value, req.user.id);
  })();
  res.json({ ok: true });
});

router.delete('/grades/:id', staff, (req, res) => {
  const g = db.prepare('SELECT * FROM grades WHERE id = ?').get(Number(req.params.id));
  if (!g) return bad(res, 'not_found', 404);
  db.transaction(() => {
    db.prepare('DELETE FROM grades WHERE id = ?').run(g.id);
    logHistory('delete', g.id, g.student_id, g.subject_id, g.value, null, req.user.id);
  })();
  res.json({ ok: true });
});

/* ---------- История изменений ---------- */
router.get('/history', staff, (req, res) => {
  res.json(db.prepare(`SELECT h.id, h.action, h.student_name, h.subject_name, h.old_value, h.new_value, h.at,
                              u.full_name AS user_name
                       FROM grade_history h LEFT JOIN users u ON u.id = h.user_id
                       ORDER BY h.id DESC LIMIT 300`).all());
});

module.exports = router;
