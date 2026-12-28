// 数据层：SQLite 建表、本地多用户与鉴权、用户偏好、语文内容资产加载
import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const ROOT = path.resolve(__dirname, '..');
export const DATA_DIR = path.join(ROOT, 'data');
fs.mkdirSync(DATA_DIR, { recursive: true });

export const DB_PATH = process.env.APP_DB_PATH || path.join(DATA_DIR, 'app.db');
export const db = new DatabaseSync(DB_PATH);
db.exec('PRAGMA journal_mode = WAL');
db.exec('PRAGMA foreign_keys = ON');

export const readJson = (name, fallback) => {
  try { return JSON.parse(fs.readFileSync(path.join(DATA_DIR, name), 'utf8')); } catch { return fallback; }
};

/** 读取某前缀的全部 JSON 并合并为数组（如 recite-*.json） */
function readJsonGroup(prefix, suffix = '.json') {
  const files = fs.readdirSync(DATA_DIR).filter((f) => f.startsWith(prefix) && f.endsWith(suffix)).sort();
  const out = [];
  for (const f of files) {
    const arr = readJson(f, []);
    if (Array.isArray(arr)) out.push(...arr);
  }
  return out;
}

/* ============================== 内容资产 ============================== */
export const RECITE = readJsonGroup('recite-', '.json');
export const READINGS = [...readJson('readings-a.json', []), ...readJson('readings-b.json', [])];
export const PLAYBOOKS = readJson('playbooks.json', []).slice().sort((a, b) => (a.order || 0) - (b.order || 0));
export const ESSAYS = readJson('essays.json', { prompts: [], samples: [] });
export const ESSAY_PROMPTS = ESSAYS.prompts || [];
export const ESSAY_SAMPLES = ESSAYS.samples || [];
export const FEIHUA = readJson('feihua.json', []);
export const PRACTICE = readJson('practice.json', { sets: [], questions: [] });
export const PRACTICE_SETS = PRACTICE.sets || [];
export const QUESTIONS = PRACTICE.questions || [];

export const RECITE_MAP = new Map(RECITE.map((it) => [it.id, it]));
export const READING_MAP = new Map(READINGS.map((r) => [r.id, r]));
export const PLAYBOOK_MAP = new Map(PLAYBOOKS.map((p) => [p.id, p]));
export const PROMPT_MAP = new Map(ESSAY_PROMPTS.map((p) => [p.id, p]));
export const SAMPLE_MAP = new Map(ESSAY_SAMPLES.map((s) => [s.id, s]));
export const SET_MAP = new Map(PRACTICE_SETS.map((s) => [s.id, s]));
export const QUESTION_MAP = new Map(QUESTIONS.map((q) => [q.id, q]));

export const RECITE_KINDS = [
  { id: 'mingju', name: '名篇名句', desc: '默写高频，一字不差', icon: 'ScrollText' },
  { id: 'shici', name: '文言实词', desc: '一词多义，课内例句', icon: 'BookA' },
  { id: 'xuci', name: '文言虚词', desc: '十八虚词，用法辨析', icon: 'GitBranch' },
  { id: 'chengyu', name: '易错成语', desc: '对象褒贬，望文生义', icon: 'Sparkles' },
  { id: 'changshi', name: '文化常识', desc: '制度礼俗，称谓纪年', icon: 'Landmark' },
  { id: 'sucai', name: '作文素材', desc: '人物金句，一材多用', icon: 'Feather' },
];

/* ============================== 用户偏好 ============================== */
export const USER_DEFAULTS = {
  user_name: '同学',
  exam_date: '2027-06-07',
  daily_minutes: '40',
  target_score: '120',
  new_per_day: '8',
};
export const DEFAULT_USER = { username: 'student', password: '123456', displayName: '同学' };

export function getUserPrefs(userId) {
  const out = { ...USER_DEFAULTS };
  for (const row of db.prepare('SELECT key,value FROM user_prefs WHERE user_id=?').all(userId)) {
    if (row.key in out) out[row.key] = row.value;
  }
  return out;
}
export function setUserPref(userId, key, value) {
  db.prepare('INSERT INTO user_prefs(user_id,key,value) VALUES(?,?,?) ON CONFLICT(user_id,key) DO UPDATE SET value=excluded.value').run(userId, key, String(value));
}

/* ============================== 密码与令牌 ============================== */
function hashPassword(password, salt) { return crypto.scryptSync(String(password), salt, 32).toString('hex'); }

export function createUser({ username, password, displayName = '' }) {
  const uname = String(username || '').trim().toLowerCase();
  if (!/^[a-zA-Z0-9_\u4e00-\u9fa5]{2,20}$/.test(uname)) throw new Error('用户名需为 2–20 位字母、数字、下划线或中文');
  if (String(password || '').length < 6) throw new Error('密码至少 6 位');
  if (db.prepare('SELECT id FROM users WHERE username=?').get(uname)) throw new Error('用户名已存在，换一个试试');
  const salt = crypto.randomBytes(12).toString('hex');
  const now = new Date().toISOString();
  const info = db.prepare('INSERT INTO users(username,display_name,password_hash,created_at) VALUES(?,?,?,?)')
    .run(uname, String(displayName || uname).slice(0, 20), `${salt}:${hashPassword(password, salt)}`, now);
  const id = Number(info.lastInsertRowid);
  for (const [k, v] of Object.entries({ ...USER_DEFAULTS, user_name: String(displayName || username).slice(0, 20) })) setUserPref(id, k, v);
  return getUserById(id);
}

export function verifyUser(username, password) {
  const uname = String(username || '').trim().toLowerCase();
  const row = db.prepare('SELECT * FROM users WHERE username=?').get(uname);
  if (!row) return null;
  const [salt, hash] = String(row.password_hash || '').split(':');
  if (!salt || !hash) return null;
  const test = hashPassword(password, salt);
  const a = Buffer.from(test, 'hex'); const b = Buffer.from(hash, 'hex');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  db.prepare('UPDATE users SET last_login_at=? WHERE id=?').run(new Date().toISOString(), row.id);
  return row;
}

export function getUserById(id) {
  const row = db.prepare('SELECT id, username, display_name, created_at, last_login_at FROM users WHERE id=?').get(Number(id));
  if (!row) return null;
  return { id: row.id, username: row.username, displayName: row.display_name || row.username, createdAt: row.created_at, lastLoginAt: row.last_login_at, prefs: getUserPrefs(row.id) };
}
export function publicUser(user) {
  if (!user) return null;
  return { id: user.id, username: user.username, displayName: user.displayName, prefs: user.prefs };
}
export function createToken(userId) {
  const token = crypto.randomBytes(32).toString('hex');
  const now = Date.now();
  db.prepare('INSERT INTO auth_tokens(token,user_id,created_at,expires_at) VALUES(?,?,?,?)').run(token, userId, new Date(now).toISOString(), new Date(now + 30 * 86400000).toISOString());
  return token;
}
export function getUserIdByToken(token) {
  if (!token) return null;
  const row = db.prepare('SELECT user_id, expires_at FROM auth_tokens WHERE token=?').get(token);
  if (!row) return null;
  if (row.expires_at && row.expires_at < new Date().toISOString()) { db.prepare('DELETE FROM auth_tokens WHERE token=?').run(token); return null; }
  return row.user_id;
}
export function deleteToken(token) { if (token) db.prepare('DELETE FROM auth_tokens WHERE token=?').run(token); }
export function changePassword(userId, oldPassword, newPassword) {
  const row = db.prepare('SELECT * FROM users WHERE id=?').get(userId);
  if (!row) throw new Error('用户不存在');
  const [salt, hash] = String(row.password_hash || '').split(':');
  const a = Buffer.from(hashPassword(oldPassword, salt), 'hex'); const b = Buffer.from(hash || '', 'hex');
  if (!a.length || a.length !== b.length || !crypto.timingSafeEqual(a, b)) throw new Error('原密码不正确');
  if (String(newPassword || '').length < 6) throw new Error('新密码至少 6 位');
  const ns = crypto.randomBytes(12).toString('hex');
  db.prepare('UPDATE users SET password_hash=? WHERE id=?').run(`${ns}:${hashPassword(newPassword, ns)}`, userId);
  db.prepare('DELETE FROM auth_tokens WHERE user_id=?').run(userId);
}

/* ============================== 建表 ============================== */
const DDL = [
  `CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY AUTOINCREMENT, username TEXT UNIQUE NOT NULL, display_name TEXT DEFAULT '', password_hash TEXT NOT NULL, created_at TEXT, last_login_at TEXT)`,
  `CREATE TABLE IF NOT EXISTS user_prefs (user_id INTEGER NOT NULL, key TEXT NOT NULL, value TEXT, PRIMARY KEY(user_id, key))`,
  `CREATE TABLE IF NOT EXISTS auth_tokens (token TEXT PRIMARY KEY, user_id INTEGER NOT NULL, created_at TEXT, expires_at TEXT)`,
  `CREATE TABLE IF NOT EXISTS daily (user_id INTEGER NOT NULL, date TEXT NOT NULL, xp INTEGER DEFAULT 0, rec_new INTEGER DEFAULT 0, rec_review INTEGER DEFAULT 0, readings INTEGER DEFAULT 0, practice INTEGER DEFAULT 0, essays INTEGER DEFAULT 0, minutes INTEGER DEFAULT 0, correct INTEGER DEFAULT 0, total INTEGER DEFAULT 0, PRIMARY KEY(user_id, date))`,
  `CREATE TABLE IF NOT EXISTS activity (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL, date TEXT NOT NULL, kind TEXT, ref TEXT, correct INTEGER DEFAULT 0, duration_ms INTEGER DEFAULT 0, hour INTEGER DEFAULT 0, created_at TEXT)`,
  `CREATE TABLE IF NOT EXISTS item_memory (user_id INTEGER NOT NULL, item_id TEXT NOT NULL, state TEXT DEFAULT 'new', stability REAL DEFAULT 0, difficulty REAL DEFAULT 5, reps INTEGER DEFAULT 0, lapses INTEGER DEFAULT 0, interval_days REAL DEFAULT 0, due_at TEXT, last_review_at TEXT, last_rating INTEGER DEFAULT 0, created_at TEXT, updated_at TEXT, PRIMARY KEY(user_id, item_id))`,
  `CREATE TABLE IF NOT EXISTS reading_attempts (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL, reading_id TEXT NOT NULL, score INTEGER DEFAULT 0, total INTEGER DEFAULT 0, duration_ms INTEGER DEFAULT 0, answers_json TEXT, finished_at TEXT)`,
  `CREATE TABLE IF NOT EXISTS practice_attempts (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL, set_id TEXT NOT NULL, score INTEGER DEFAULT 0, total INTEGER DEFAULT 0, duration_ms INTEGER DEFAULT 0, answers_json TEXT, detail_json TEXT, created_at TEXT)`,
  `CREATE TABLE IF NOT EXISTS essay_attempts (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL, sample_id TEXT NOT NULL, words INTEGER DEFAULT 0, content TEXT, created_at TEXT)`,
  `CREATE TABLE IF NOT EXISTS plan_tasks (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL, date TEXT NOT NULL, kind TEXT, title TEXT, subtitle TEXT DEFAULT '', minutes INTEGER DEFAULT 10, target_count INTEGER DEFAULT 1, href TEXT DEFAULT '/', priority INTEGER DEFAULT 2, done INTEGER DEFAULT 0, source TEXT DEFAULT 'adaptive', created_at TEXT, completed_at TEXT)`,
  `CREATE TABLE IF NOT EXISTS feihua_sessions (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL, char TEXT, score INTEGER DEFAULT 0, lines INTEGER DEFAULT 0, duration_ms INTEGER DEFAULT 0, created_at TEXT)`,
  `CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT)`,
  `CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT)`,
];
for (const sql of DDL) db.exec(sql);
db.exec('CREATE INDEX IF NOT EXISTS idx_activity_user_date ON activity(user_id, date)');
db.exec('CREATE INDEX IF NOT EXISTS idx_itemmem_user_due ON item_memory(user_id, due_at)');

export function getSetting(key) {
  const row = db.prepare('SELECT value FROM settings WHERE key=?').get(String(key));
  return row ? row.value : '';
}
export function setSetting(key, value) {
  db.prepare('INSERT INTO settings(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value').run(String(key), String(value));
}

export function initDefaultUser() {
  const exists = db.prepare('SELECT id FROM users WHERE username=?').get(DEFAULT_USER.username);
  if (!exists) {
    try { createUser(DEFAULT_USER); } catch { /* ignore */ }
  }
}

export function resetUserData(uid) {
  for (const t of ['item_memory', 'daily', 'activity', 'reading_attempts', 'practice_attempts', 'essay_attempts', 'plan_tasks', 'feihua_sessions']) {
    db.prepare(`DELETE FROM ${t} WHERE user_id=?`).run(uid);
  }
}
