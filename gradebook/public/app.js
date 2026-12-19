import { t, setLang, getLang, hasSavedLang, LANGS } from './i18n.js';

const S = {
  user: null, pub: {}, settings: {}, tab: 'journal',
  groups: [], subjects: [], students: [], grades: [], history: [], users: [],
  groupId: null, subjectId: null, dirGroup: ''
};
const $app = document.getElementById('app');

/* ---------- утилиты ---------- */
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const today = () => new Date().toISOString().slice(0, 10);
const avg = list => list.length ? (list.reduce((a, g) => a + g.value, 0) / list.length).toFixed(2) : '—';

async function api(path, opts = {}) {
  const r = await fetch('/api' + path, {
    method: opts.method || 'GET',
    headers: { 'Content-Type': 'application/json' },
    body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined
  });
  let data = null;
  try { data = await r.json(); } catch { /* пустой ответ */ }
  if (!r.ok) {
    const e = new Error((data && data.error) || 'server');
    e.status = r.status;
    throw e;
  }
  return data;
}

const errText = e => { const k = 'err_' + e.message; const v = t(k); return v === k ? e.message : v; };

let toastTimer;
function toast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg; el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.hidden = true; }, 2800);
}

function handleErr(e) {
  if (e.status === 401 && S.user) { S.user = null; render(); return; }
  toast(errText(e));
}

function gradeClass(v) {
  const min = Number(S.settings.grade_min || 1), max = Number(S.settings.grade_max || 5);
  const r = (v - min) / Math.max(1, max - min);
  return r < 0.4 ? 'bad' : r < 0.7 ? 'mid' : 'good';
}

const opts = (items, sel, label = x => x.name) =>
  items.map(x => `<option value="${x.id}" ${String(x.id) === String(sel) ? 'selected' : ''}>${esc(label(x))}</option>`).join('');
const field = (label, name, val = '', attrs = '') => `<label>${esc(label)}<input name="${name}" value="${esc(val)}" ${attrs}></label>`;
const langSelect = () => `<select data-change="lang" aria-label="${esc(t('language'))}">${Object.entries(LANGS).map(([k, v]) => `<option value="${k}" ${k === getLang() ? 'selected' : ''}>${v}</option>`).join('')}</select>`;

/* ---------- модальное окно ---------- */
function modal(title, body, onSubmit, onDelete) {
  const d = document.createElement('dialog');
  d.innerHTML = `<form class="modal"><h3>${esc(title)}</h3>${body}<p class="err" hidden></p>
    <div class="row end">${onDelete ? `<button type="button" class="btn danger" data-del>${t('delete')}</button>` : ''}<span class="grow"></span>
    <button type="button" class="btn" data-cancel>${t('cancel')}</button><button class="btn primary">${t('save')}</button></div></form>`;
  document.body.appendChild(d);
  const form = d.querySelector('form'), err = d.querySelector('.err');
  const close = () => { d.close(); d.remove(); };
  const fail = e => { err.textContent = errText(e); err.hidden = false; };
  d.addEventListener('cancel', () => d.remove());
  d.querySelector('[data-cancel]').onclick = close;
  if (onDelete) d.querySelector('[data-del]').onclick = async () => {
    if (!confirm(t('confirmDelete'))) return;
    try { await onDelete(); close(); } catch (e) { fail(e); }
  };
  form.addEventListener('submit', async ev => {
    ev.preventDefault();
    try { await onSubmit(Object.fromEntries(new FormData(form))); close(); } catch (e) { fail(e); }
  });
  d.showModal();
  const first = form.querySelector('input,select'); if (first) first.focus();
}

/* ---------- загрузка данных ---------- */
async function loadBase() {
  S.settings = await api('/settings');
}

async function loadTab() {
  try {
    if (S.user.role === 'student') {
      const [subjects, students, grades] = await Promise.all([api('/subjects'), api('/students'), api('/grades').catch(e => { if (e.message === 'view_disabled') { toast(errText(e)); return []; } throw e; })]);
      S.subjects = subjects; S.students = students; S.grades = grades;
    } else if (S.tab === 'journal') {
      const [groups, subjects] = await Promise.all([api('/groups'), api('/subjects')]);
      S.groups = groups; S.subjects = subjects;
      if (!groups.some(g => g.id === S.groupId)) S.groupId = groups[0] ? groups[0].id : null;
      if (!subjects.some(s => s.id === S.subjectId)) S.subjectId = subjects[0] ? subjects[0].id : null;
      if (S.groupId && S.subjectId) {
        [S.students, S.grades] = await Promise.all([api(`/students?group_id=${S.groupId}`), api(`/grades?group_id=${S.groupId}&subject_id=${S.subjectId}`)]);
      } else { S.students = []; S.grades = []; }
    } else if (S.tab === 'directory') {
      [S.groups, S.subjects, S.students] = await Promise.all([api('/groups'), api('/subjects'), api('/students')]);
    } else if (S.tab === 'history') {
      S.history = await api('/history');
    } else if (S.tab === 'users') {
      [S.users, S.students] = await Promise.all([api('/users'), api('/students')]);
    }
  } catch (e) { handleErr(e); }
}

async function refresh() { await loadTab(); render(); }

/* ---------- представления ---------- */
function loginView() {
  return `<div class="login"><div class="langs">${langSelect()}</div><div class="card">
    <h1>📒 ${esc(S.pub.school_name || t('appTitle'))}</h1><p class="muted">${t('appTitle')}</p>
    <form id="loginForm">
      <label class="muted">${t('username')}<input name="username" autocomplete="username" required autofocus></label>
      <label class="muted">${t('password')}<input name="password" type="password" autocomplete="current-password" required></label>
      <p class="err" id="loginErr" hidden></p>
      <button class="btn primary">${t('signIn')}</button>
    </form>
    <p class="hint"><b>${t('demo')}:</b><br>admin / admin123<br>teacher / teacher123<br>student / student123</p>
  </div></div>`;
}

function tabsFor() {
  if (S.user.role === 'student') return ['myGrades'];
  const base = ['journal', 'directory', 'history'];
  return S.user.role === 'admin' ? [...base, 'users', 'settings'] : base;
}

function shell(content) {
  return `<header class="top"><div class="brand">📒 ${esc(S.settings.school_name || t('appTitle'))}</div>
    <nav>${tabsFor().map(x => `<button class="tab ${S.tab === x ? 'on' : ''}" data-act="tab" data-v="${x}">${t(x)}</button>`).join('')}</nav>
    <div class="right">${langSelect()}<span class="who">${esc(S.user.full_name)} · ${t('role_' + S.user.role)}</span>
    <button class="btn sm" data-act="pwd">${t('changePassword')}</button><button class="btn sm" data-act="logout">${t('signOut')}</button></div></header>
    <main>${content}</main>`;
}

function journalView() {
  if (!S.groups.length || !S.subjects.length) return `<div class="card muted">${t('noData')}: ${t('groups')} / ${t('subjects')} → ${t('directory')}</div>`;
  const rows = S.students.map(st => {
    const gr = S.grades.filter(g => g.student_id === st.id);
    return `<tr><td>${esc(st.full_name)}</td><td><div class="chips">${gr.map(g =>
      `<button class="chip ${gradeClass(g.value)}" data-act="editGrade" data-id="${g.id}" title="${esc(g.grade_date + (g.comment ? ' — ' + g.comment : ''))}">${g.value}</button>`).join('')}
      <button class="chip add" data-act="addGrade" data-id="${st.id}" title="${t('add')}">+</button></div></td><td class="avg">${avg(gr)}</td></tr>`;
  }).join('');
  return `<div class="card"><div class="toolbar">
    <label>${t('group')}<select data-change="group">${opts(S.groups, S.groupId)}</select></label>
    <label>${t('subject')}<select data-change="subject">${opts(S.subjects, S.subjectId)}</select></label></div>
    ${S.students.length ? `<table><thead><tr><th>${t('student')}</th><th>${t('grade')}</th><th>${t('average')}</th></tr></thead><tbody>${rows}</tbody>
    <tfoot><tr><td colspan="2">${t('classAverage')}</td><td>${avg(S.grades)}</td></tr></tfoot></table>` : `<p class="muted">${t('noData')}</p>`}</div>`;
}

function studentView() {
  if (!S.grades.length) return `<div class="card muted">${t('noData')}</div>`;
  const rows = S.subjects.map(sj => {
    const gr = S.grades.filter(g => g.subject_id === sj.id);
    if (!gr.length) return '';
    return `<tr><td>${esc(sj.name)}</td><td><div class="chips">${gr.map(g =>
      `<span class="chip ${gradeClass(g.value)}" title="${esc(g.grade_date + (g.comment ? ' — ' + g.comment : ''))}">${g.value}</span>`).join('')}</div></td><td class="avg">${avg(gr)}</td></tr>`;
  }).join('');
  const me = S.students[0];
  return `<div class="card"><h3>${esc(me ? me.full_name : S.user.full_name)}</h3>
    <table><thead><tr><th>${t('subject')}</th><th>${t('grade')}</th><th>${t('average')}</th></tr></thead><tbody>${rows}</tbody>
    <tfoot><tr><td colspan="2">${t('overall')}</td><td>${avg(S.grades)}</td></tr></tfoot></table></div>`;
}

function directoryView() {
  const groupsList = S.groups.map(g => `<li><span>${esc(g.name)} <span class="muted">(${g.students_count} ${t('studentsCount')})</span></span>
    <span class="row"><button class="btn sm" data-act="editGroup" data-id="${g.id}">${t('edit')}</button><button class="btn sm danger" data-act="delGroup" data-id="${g.id}">${t('delete')}</button></span></li>`).join('');
  const subjList = S.subjects.map(s => `<li><span>${esc(s.name)}</span>
    <span class="row"><button class="btn sm" data-act="editSubject" data-id="${s.id}">${t('edit')}</button><button class="btn sm danger" data-act="delSubject" data-id="${s.id}">${t('delete')}</button></span></li>`).join('');
  const list = S.students.filter(s => !S.dirGroup || String(s.group_id) === String(S.dirGroup));
  const gname = id => (S.groups.find(g => g.id === id) || {}).name || '';
  const stRows = list.map(s => `<tr><td>${esc(s.full_name)}</td><td>${esc(gname(s.group_id))}</td>
    <td><span class="row"><button class="btn sm" data-act="editStudent" data-id="${s.id}">${t('edit')}</button><button class="btn sm danger" data-act="delStudent" data-id="${s.id}">${t('delete')}</button></span></td></tr>`).join('');
  return `<div class="grid3">
    <div class="card"><h3>${t('groups')}</h3><ul class="list">${groupsList || `<li class="muted">${t('noData')}</li>`}</ul><button class="btn primary" data-act="addGroup">${t('add')}</button></div>
    <div class="card"><h3>${t('subjects')}</h3><ul class="list">${subjList || `<li class="muted">${t('noData')}</li>`}</ul><button class="btn primary" data-act="addSubject">${t('add')}</button></div></div>
    <div class="card"><h3>${t('students')}</h3><div class="toolbar">
      <label>${t('group')}<select data-change="dirGroup"><option value="">${t('allGroups')}</option>${opts(S.groups, S.dirGroup)}</select></label>
      <button class="btn primary" data-act="addStudent">${t('add')}</button></div>
      ${list.length ? `<table><thead><tr><th>${t('fullName')}</th><th>${t('group')}</th><th>${t('actions')}</th></tr></thead><tbody>${stRows}</tbody></table>` : `<p class="muted">${t('noData')}</p>`}</div>`;
}

function historyView() {
  if (!S.history.length) return `<div class="card muted">${t('noData')}</div>`;
  const rows = S.history.map(h => `<tr><td>${esc(h.at)}</td><td>${esc(h.user_name || '—')}</td><td>${t('act_' + h.action)}</td>
    <td>${esc(h.student_name || '—')}</td><td>${esc(h.subject_name || '—')}</td><td>${h.old_value ?? '—'} → ${h.new_value ?? '—'}</td></tr>`).join('');
  return `<div class="card"><table><thead><tr><th>${t('when')} (UTC)</th><th>${t('who')}</th><th>${t('action')}</th><th>${t('student')}</th><th>${t('subject')}</th><th>${t('grade')}</th></tr></thead><tbody>${rows}</tbody></table></div>`;
}

function usersView() {
  const rows = S.users.map(u => `<tr><td>${esc(u.username)}</td><td>${esc(u.full_name)}</td><td>${t('role_' + u.role)}</td><td>${esc(u.student_name || '—')}</td>
    <td><span class="row"><button class="btn sm" data-act="editUser" data-id="${u.id}">${t('edit')}</button>${u.id === S.user.id ? '' : `<button class="btn sm danger" data-act="delUser" data-id="${u.id}">${t('delete')}</button>`}</span></td></tr>`).join('');
  return `<div class="card"><div class="toolbar"><button class="btn primary" data-act="addUser">${t('add')}</button></div>
    <table><thead><tr><th>${t('username')}</th><th>${t('fullName')}</th><th>${t('role')}</th><th>${t('linkedStudent')}</th><th>${t('actions')}</th></tr></thead><tbody>${rows}</tbody></table></div>`;
}

function settingsView() {
  const s = S.settings;
  return `<div class="card"><form id="settingsForm" class="form">
    ${field(t('schoolName'), 'school_name', s.school_name, 'required maxlength="100"')}
    ${field(t('gradeMin'), 'grade_min', s.grade_min, 'type="number" min="0" max="999" required')}
    ${field(t('gradeMax'), 'grade_max', s.grade_max, 'type="number" min="1" max="1000" required')}
    <label>${t('defaultLang')}<select name="default_lang">${Object.entries(LANGS).map(([k, v]) => `<option value="${k}" ${k === s.default_lang ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
    <label class="check"><input type="checkbox" name="allow_student_view" ${s.allow_student_view === '1' ? 'checked' : ''}> ${t('allowStudentView')}</label>
    <div><button class="btn primary">${t('save')}</button></div></form></div>`;
}

function render() {
  if (!S.user) { $app.innerHTML = loginView(); return; }
  const v = { myGrades: studentView, journal: journalView, directory: directoryView, history: historyView, users: usersView, settings: settingsView }[S.tab] || journalView;
  const focus = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.change : null;
  $app.innerHTML = shell(v());
  if (focus) { const el = $app.querySelector(`[data-change="${focus}"]`); if (el) el.focus(); }
}

/* ---------- действия ---------- */
const byId = (list, id) => list.find(x => String(x.id) === String(id));
const minMax = () => `type="number" step="1" min="${esc(S.settings.grade_min)}" max="${esc(S.settings.grade_max)}" required`;

function gradeForm(g) {
  return field(t('grade'), 'value', g ? g.value : '', minMax()) + field(t('date'), 'grade_date', g ? g.grade_date : today(), 'type="date" required')
    + field(t('comment'), 'comment', g ? g.comment : '', 'maxlength="300"');
}

function userForm(u) {
  const role = u ? u.role : 'student';
  return field(t('username'), 'username', u ? u.username : '', 'required pattern="[a-zA-Z0-9_.\\-]{3,32}" autocomplete="off"')
    + field(t('fullName'), 'full_name', u ? u.full_name : '', 'required maxlength="100"')
    + `<label>${t('password')}<input name="password" type="password" autocomplete="new-password" ${u ? `placeholder="${esc(t('passwordHint'))}"` : 'required minlength="6"'}></label>`
    + `<label>${t('role')}<select name="role">${['admin', 'teacher', 'student'].map(r => `<option value="${r}" ${r === role ? 'selected' : ''}>${t('role_' + r)}</option>`).join('')}</select></label>`
    + `<label>${t('linkedStudent')}<select name="student_id"><option value="">${t('noLink')}</option>${opts(S.students, u ? u.student_id : '', s => s.full_name)}</select></label>`;
}

const actions = {
  async tab(d) { S.tab = d.v; await refresh(); },
  async logout() { try { await api('/auth/logout', { method: 'POST' }); } catch { /* ignore */ } S.user = null; render(); },
  pwd() {
    modal(t('changePassword'),
      `<label>${t('oldPassword')}<input name="old_password" type="password" required autocomplete="current-password"></label>
       <label>${t('newPassword')}<input name="new_password" type="password" required minlength="6" autocomplete="new-password"></label>`,
      async data => { await api('/auth/password', { method: 'POST', body: data }); toast(t('passwordChanged')); });
  },
  addGrade(d) {
    modal(t('gradeFor') + ': ' + esc(byId(S.students, d.id).full_name), gradeForm(null), async data => {
      await api('/grades', { method: 'POST', body: { ...data, student_id: Number(d.id), subject_id: S.subjectId } });
      await refresh();
    });
  },
  editGrade(d) {
    const g = byId(S.grades, d.id);
    modal(t('edit') + ': ' + (byId(S.students, g.student_id) || {}).full_name, gradeForm(g), async data => {
      await api('/grades/' + g.id, { method: 'PUT', body: data }); await refresh();
    }, async () => { await api('/grades/' + g.id, { method: 'DELETE' }); await refresh(); });
  },
  addGroup() { modal(t('newGroup'), field(t('name'), 'name', '', 'required maxlength="50"'), async x => { await api('/groups', { method: 'POST', body: x }); await refresh(); }); },
  editGroup(d) { const g = byId(S.groups, d.id); modal(t('renameGroup'), field(t('name'), 'name', g.name, 'required maxlength="50"'), async x => { await api('/groups/' + g.id, { method: 'PUT', body: x }); await refresh(); }); },
  async delGroup(d) { if (confirm(t('confirmDelete'))) { try { await api('/groups/' + d.id, { method: 'DELETE' }); await refresh(); } catch (e) { handleErr(e); } } },
  addSubject() { modal(t('newSubject'), field(t('name'), 'name', '', 'required maxlength="80"'), async x => { await api('/subjects', { method: 'POST', body: x }); await refresh(); }); },
  editSubject(d) { const s = byId(S.subjects, d.id); modal(t('renameSubject'), field(t('name'), 'name', s.name, 'required maxlength="80"'), async x => { await api('/subjects/' + s.id, { method: 'PUT', body: x }); await refresh(); }); },
  async delSubject(d) { if (confirm(t('confirmDelete'))) { try { await api('/subjects/' + d.id, { method: 'DELETE' }); await refresh(); } catch (e) { handleErr(e); } } },
  addStudent() {
    if (!S.groups.length) return toast(t('noData') + ': ' + t('groups'));
    modal(t('newStudent'),
      field(t('fullName'), 'full_name', '', 'required maxlength="100"') + `<label>${t('group')}<select name="group_id">${opts(S.groups, S.dirGroup || S.groups[0].id)}</select></label>
       <p class="muted" style="margin:0">${t('createAccount')}</p>
       ${field(t('username'), 'username', '', 'autocomplete="off"')}<label>${t('password')}<input name="password" type="password" autocomplete="new-password"></label>`,
      async x => { await api('/students', { method: 'POST', body: x }); await refresh(); });
  },
  editStudent(d) {
    const s = byId(S.students, d.id);
    modal(t('editStudent'), field(t('fullName'), 'full_name', s.full_name, 'required maxlength="100"') + `<label>${t('group')}<select name="group_id">${opts(S.groups, s.group_id)}</select></label>`,
      async x => { await api('/students/' + s.id, { method: 'PUT', body: x }); await refresh(); });
  },
  async delStudent(d) { if (confirm(t('confirmDelete'))) { try { await api('/students/' + d.id, { method: 'DELETE' }); await refresh(); } catch (e) { handleErr(e); } } },
  addUser() { modal(t('newUser'), userForm(null), async x => { await api('/users', { method: 'POST', body: x }); await refresh(); }); },
  editUser(d) { const u = byId(S.users, d.id); modal(t('editUser'), userForm(u), async x => { await api('/users/' + u.id, { method: 'PUT', body: x }); await refresh(); }); },
  async delUser(d) { if (confirm(t('confirmDelete'))) { try { await api('/users/' + d.id, { method: 'DELETE' }); await refresh(); } catch (e) { handleErr(e); } } }
};

$app.addEventListener('click', e => {
  const el = e.target.closest('[data-act]');
  if (el && actions[el.dataset.act]) Promise.resolve(actions[el.dataset.act](el.dataset)).catch(handleErr);
});

$app.addEventListener('change', async e => {
  const k = e.target.dataset && e.target.dataset.change;
  if (!k) return;
  const v = e.target.value;
  if (k === 'lang') {
    setLang(v);
    if (S.user) api('/auth/lang', { method: 'POST', body: { lang: v } }).catch(() => {});
    render();
  } else if (k === 'group') { S.groupId = Number(v); await refresh(); }
  else if (k === 'subject') { S.subjectId = Number(v); await refresh(); }
  else if (k === 'dirGroup') { S.dirGroup = v; render(); }
});

$app.addEventListener('submit', async e => {
  e.preventDefault();
  if (e.target.id === 'loginForm') {
    const data = Object.fromEntries(new FormData(e.target));
    try {
      S.user = await api('/auth/login', { method: 'POST', body: data });
      if (S.user.lang) setLang(S.user.lang);
      await loadBase();
      S.tab = S.user.role === 'student' ? 'myGrades' : 'journal';
      await loadTab(); render();
    } catch (err) {
      const p = document.getElementById('loginErr');
      p.textContent = errText(err); p.hidden = false;
    }
  } else if (e.target.id === 'settingsForm') {
    const f = new FormData(e.target);
    try {
      S.settings = await api('/settings', {
        method: 'PUT',
        body: { school_name: f.get('school_name'), grade_min: Number(f.get('grade_min')), grade_max: Number(f.get('grade_max')),
                default_lang: f.get('default_lang'), allow_student_view: f.get('allow_student_view') === 'on' }
      });
      toast(t('saved')); render();
    } catch (err) { handleErr(err); }
  }
});

/* ---------- старт ---------- */
(async function boot() {
  try { S.pub = await (await fetch('/api/public')).json(); } catch { S.pub = {}; }
  if (!hasSavedLang() && S.pub.default_lang) setLang(S.pub.default_lang);
  try {
    S.user = await api('/auth/me');
    if (S.user.lang) setLang(S.user.lang);
    await loadBase();
    S.tab = S.user.role === 'student' ? 'myGrades' : 'journal';
    await loadTab();
  } catch { S.user = null; }
  render();
})();
