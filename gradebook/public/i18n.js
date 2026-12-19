export const LANGS = { ru: 'Русский', en: 'English', uz: "O'zbekcha" };

const DICT = {
  ru: {
    appTitle: 'Электронный журнал', login: 'Вход', username: 'Логин', password: 'Пароль', signIn: 'Войти', signOut: 'Выйти',
    journal: 'Журнал', directory: 'Справочники', history: 'История', users: 'Пользователи', settings: 'Настройки', myGrades: 'Мои оценки',
    group: 'Группа', groups: 'Группы', subject: 'Предмет', subjects: 'Предметы', student: 'Студент', students: 'Студенты',
    average: 'Средний', classAverage: 'Средний по группе', add: 'Добавить', edit: 'Изменить', delete: 'Удалить', save: 'Сохранить', cancel: 'Отмена',
    date: 'Дата', comment: 'Комментарий', grade: 'Оценка', role: 'Роль', role_admin: 'Администратор', role_teacher: 'Учитель', role_student: 'Студент',
    fullName: 'ФИО', language: 'Язык', schoolName: 'Название школы', gradeMin: 'Минимальная оценка', gradeMax: 'Максимальная оценка',
    allowStudentView: 'Студенты могут видеть свои оценки', defaultLang: 'Язык по умолчанию', changePassword: 'Сменить пароль',
    oldPassword: 'Текущий пароль', newPassword: 'Новый пароль (мин. 6 символов)', saved: 'Сохранено', confirmDelete: 'Удалить? Это действие необратимо.',
    noData: 'Нет данных', action: 'Действие', act_create: 'Добавлена', act_update: 'Изменена', act_delete: 'Удалена', when: 'Когда', who: 'Кто',
    linkedStudent: 'Связанный студент', createAccount: 'Создать учётную запись (необязательно)', name: 'Название', actions: 'Действия',
    newGroup: 'Новая группа', newSubject: 'Новый предмет', newStudent: 'Новый студент', newUser: 'Новый пользователь', editUser: 'Редактирование пользователя',
    noLink: '— не выбран —', overall: 'Общий средний', allGroups: 'Все группы', passwordChanged: 'Пароль изменён',
    passwordHint: 'Оставьте пустым, чтобы не менять', gradeFor: 'Оценка', studentsCount: 'студентов',
    demo: 'Демо-доступ', renameGroup: 'Переименовать группу', renameSubject: 'Переименовать предмет', editStudent: 'Редактирование студента',
    err_invalid_credentials: 'Неверный логин или пароль', err_forbidden: 'Недостаточно прав', err_unauthorized: 'Требуется вход',
    err_invalid_data: 'Некорректные данные', err_not_found: 'Не найдено', err_exists: 'Такая запись уже существует',
    err_grade_range: 'Оценка вне допустимого диапазона', err_password_short: 'Пароль слишком короткий (мин. 6 символов)',
    err_self: 'Нельзя менять роль или удалять самого себя', err_bad_old_password: 'Текущий пароль указан неверно',
    err_view_disabled: 'Просмотр оценок студентами отключён администратором', err_too_many: 'Слишком много попыток, подождите минуту', err_server: 'Ошибка сервера'
  },
  en: {
    appTitle: 'Gradebook', login: 'Sign in', username: 'Username', password: 'Password', signIn: 'Sign in', signOut: 'Sign out',
    journal: 'Gradebook', directory: 'Directory', history: 'History', users: 'Users', settings: 'Settings', myGrades: 'My grades',
    group: 'Group', groups: 'Groups', subject: 'Subject', subjects: 'Subjects', student: 'Student', students: 'Students',
    average: 'Average', classAverage: 'Group average', add: 'Add', edit: 'Edit', delete: 'Delete', save: 'Save', cancel: 'Cancel',
    date: 'Date', comment: 'Comment', grade: 'Grade', role: 'Role', role_admin: 'Administrator', role_teacher: 'Teacher', role_student: 'Student',
    fullName: 'Full name', language: 'Language', schoolName: 'School name', gradeMin: 'Minimum grade', gradeMax: 'Maximum grade',
    allowStudentView: 'Students can view their grades', defaultLang: 'Default language', changePassword: 'Change password',
    oldPassword: 'Current password', newPassword: 'New password (min. 6 characters)', saved: 'Saved', confirmDelete: 'Delete? This cannot be undone.',
    noData: 'No data', action: 'Action', act_create: 'Created', act_update: 'Updated', act_delete: 'Deleted', when: 'When', who: 'By',
    linkedStudent: 'Linked student', createAccount: 'Create account (optional)', name: 'Name', actions: 'Actions',
    newGroup: 'New group', newSubject: 'New subject', newStudent: 'New student', newUser: 'New user', editUser: 'Edit user',
    noLink: '— none —', overall: 'Overall average', allGroups: 'All groups', passwordChanged: 'Password changed',
    passwordHint: 'Leave empty to keep unchanged', gradeFor: 'Grade', studentsCount: 'students',
    demo: 'Demo access', renameGroup: 'Rename group', renameSubject: 'Rename subject', editStudent: 'Edit student',
    err_invalid_credentials: 'Invalid username or password', err_forbidden: 'Access denied', err_unauthorized: 'Sign in required',
    err_invalid_data: 'Invalid data', err_not_found: 'Not found', err_exists: 'This record already exists',
    err_grade_range: 'Grade is out of the allowed range', err_password_short: 'Password is too short (min. 6 characters)',
    err_self: 'You cannot change your own role or delete yourself', err_bad_old_password: 'Current password is incorrect',
    err_view_disabled: 'Grade viewing for students is disabled by the administrator', err_too_many: 'Too many attempts, wait a minute', err_server: 'Server error'
  },
  uz: {
    appTitle: 'Elektron jurnal', login: 'Kirish', username: 'Login', password: 'Parol', signIn: 'Kirish', signOut: 'Chiqish',
    journal: 'Jurnal', directory: "Ma'lumotnoma", history: 'Tarix', users: 'Foydalanuvchilar', settings: 'Sozlamalar', myGrades: 'Mening baholarim',
    group: 'Guruh', groups: 'Guruhlar', subject: 'Fan', subjects: 'Fanlar', student: 'Talaba', students: 'Talabalar',
    average: "O'rtacha", classAverage: "Guruh o'rtachasi", add: "Qo'shish", edit: "O'zgartirish", delete: "O'chirish", save: 'Saqlash', cancel: 'Bekor qilish',
    date: 'Sana', comment: 'Izoh', grade: 'Baho', role: 'Rol', role_admin: 'Administrator', role_teacher: "O'qituvchi", role_student: 'Talaba',
    fullName: 'F.I.Sh.', language: 'Til', schoolName: 'Maktab nomi', gradeMin: 'Minimal baho', gradeMax: 'Maksimal baho',
    allowStudentView: "Talabalar o'z baholarini ko'ra oladi", defaultLang: 'Standart til', changePassword: "Parolni o'zgartirish",
    oldPassword: 'Joriy parol', newPassword: 'Yangi parol (kamida 6 belgi)', saved: 'Saqlandi', confirmDelete: "O'chirilsinmi? Buni qaytarib bo'lmaydi.",
    noData: "Ma'lumot yo'q", action: 'Amal', act_create: "Qo'shildi", act_update: "O'zgartirildi", act_delete: "O'chirildi", when: 'Qachon', who: 'Kim',
    linkedStudent: 'Bog\'langan talaba', createAccount: 'Akkaunt yaratish (ixtiyoriy)', name: 'Nomi', actions: 'Amallar',
    newGroup: 'Yangi guruh', newSubject: 'Yangi fan', newStudent: 'Yangi talaba', newUser: 'Yangi foydalanuvchi', editUser: 'Foydalanuvchini tahrirlash',
    noLink: '— tanlanmagan —', overall: "Umumiy o'rtacha", allGroups: 'Barcha guruhlar', passwordChanged: "Parol o'zgartirildi",
    passwordHint: "O'zgartirmaslik uchun bo'sh qoldiring", gradeFor: 'Baho', studentsCount: 'talaba',
    demo: 'Demo kirish', renameGroup: 'Guruh nomini o\'zgartirish', renameSubject: 'Fan nomini o\'zgartirish', editStudent: 'Talabani tahrirlash',
    err_invalid_credentials: "Login yoki parol noto'g'ri", err_forbidden: "Ruxsat yo'q", err_unauthorized: 'Kirish talab qilinadi',
    err_invalid_data: "Noto'g'ri ma'lumot", err_not_found: 'Topilmadi', err_exists: 'Bunday yozuv allaqachon mavjud',
    err_grade_range: "Baho ruxsat etilgan oraliqdan tashqarida", err_password_short: 'Parol juda qisqa (kamida 6 belgi)',
    err_self: "O'z rolingizni o'zgartira yoki o'zingizni o'chira olmaysiz", err_bad_old_password: "Joriy parol noto'g'ri",
    err_view_disabled: "Talabalarning baholarni ko'rishi administrator tomonidan o'chirilgan", err_too_many: "Juda ko'p urinish, bir daqiqa kuting", err_server: 'Server xatosi'
  }
};

let lang = localStorage.getItem('lang');
if (!DICT[lang]) lang = 'ru';
document.documentElement.lang = lang;

export function getLang() { return lang; }
export function setLang(l) {
  if (!DICT[l]) return;
  lang = l;
  localStorage.setItem('lang', l);
  document.documentElement.lang = l;
}
export function hasSavedLang() { return !!localStorage.getItem('lang'); }
export function t(key) { return (DICT[lang] && DICT[lang][key]) || DICT.en[key] || key; }
