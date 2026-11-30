// תחליף מקומי ל-Firestore (לפיתוח במחשב ולבדיקות) — מממש רק את החלק מה-API שהאתר משתמש בו.
// בענן משתמשים ב-Firestore האמיתי. אם מוגדר LOCAL_DB_FILE, הנתונים נשמרים לקובץ JSON.
const fs = require('fs');
const crypto = require('crypto');

class Snap {
  constructor(id, data) { this.id = id; this._d = data; this.exists = data !== undefined; }
  data() { return this._d === undefined ? undefined : structuredClone(this._d); }
}

class Query {
  constructor(db, col, filters = [], lim = null) { this.db = db; this.col = col; this.filters = filters; this.lim = lim; }
  where(field, op, value) {
    if (op !== '==') throw new Error('fake-firestore: only == supported');
    return new Query(this.db, this.col, [...this.filters, [field, value]], this.lim);
  }
  limit(n) { return new Query(this.db, this.col, this.filters, n); }
  async get() {
    let docs = Object.entries(this.db._col(this.col))
      .filter(([, d]) => this.filters.every(([f, v]) => d[f] === v))
      .map(([id, d]) => new Snap(id, d));
    if (this.lim != null) docs = docs.slice(0, this.lim);
    return { docs, empty: docs.length === 0, size: docs.length };
  }
}

class DocRef {
  constructor(db, col, id) { this.db = db; this.col = col; this.id = id; }
  async get() { return new Snap(this.id, this.db._col(this.col)[this.id]); }
  async set(data) { this.db._write(() => { this.db._col(this.col)[this.id] = structuredClone(data); }); }
  async create(data) {
    if (this.db._col(this.col)[this.id]) throw Object.assign(new Error('ALREADY_EXISTS'), { code: 6 });
    return this.set(data);
  }
  async update(data) {
    const c = this.db._col(this.col);
    if (!c[this.id]) throw Object.assign(new Error('NOT_FOUND'), { code: 5 });
    this.db._write(() => { Object.assign(c[this.id], structuredClone(data)); });
  }
  async delete() { this.db._write(() => { delete this.db._col(this.col)[this.id]; }); }
}

class CollectionRef extends Query {
  doc(id) { return new DocRef(this.db, this.col, id || crypto.randomBytes(10).toString('hex')); }
}

class Transaction {
  constructor() { this.ops = []; }
  get(refOrQuery) { if (this.ops.length) throw new Error('reads must come before writes'); return refOrQuery.get(); }
  set(ref, d) { this.ops.push(() => ref.set(d)); return this; }
  create(ref, d) { this.ops.push(() => ref.create(d)); return this; }
  update(ref, d) { this.ops.push(() => ref.update(d)); return this; }
  delete(ref) { this.ops.push(() => ref.delete()); return this; }
}

class FakeFirestore {
  constructor(file) {
    this.file = file; this.data = {}; this.lock = Promise.resolve();
    if (file && fs.existsSync(file)) this.data = JSON.parse(fs.readFileSync(file, 'utf8'));
  }
  _col(name) { return (this.data[name] ??= {}); }
  _write(fn) { fn(); if (this.file) fs.writeFileSync(this.file, JSON.stringify(this.data)); }
  collection(name) { return new CollectionRef(this, name); }
  // טרנזקציות רצות אחת-אחת; כל הכתיבות מתבצעות בסוף, יחד
  runTransaction(fn) {
    const run = this.lock.then(async () => {
      const t = new Transaction();
      const snapshot = structuredClone(this.data);
      const result = await fn(t);
      try { for (const op of t.ops) await op(); }
      catch (e) { this.data = snapshot; if (this.file) fs.writeFileSync(this.file, JSON.stringify(this.data)); throw e; }
      return result;
    });
    this.lock = run.catch(() => {});
    return run;
  }
}

module.exports = { FakeFirestore };
