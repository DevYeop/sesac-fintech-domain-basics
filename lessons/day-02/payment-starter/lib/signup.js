import { DatabaseSync } from 'node:sqlite';

const policyVersion = 'class-v1';

export function registerSignup(app, { filename = 'class-signups.sqlite' } = {}) {
  let database;
  app.post('/api/class-signups', (req, res) => {
    const { name, phone, marketing } = req.body ?? {};
    if (typeof name !== 'string' || !name.trim() || name.trim().length > 40 ||
        typeof phone !== 'string' || !/^010-\d{4}-\d{4}$/.test(phone) ||
        typeof marketing !== 'boolean') {
      return res.status(400).json({ message: '이름과 휴대폰 번호 형식을 확인하세요.' });
    }
    if (!database) {
      database = new DatabaseSync(filename);
      database.exec(`CREATE TABLE IF NOT EXISTS signups (
        id INTEGER PRIMARY KEY, name TEXT NOT NULL, phone TEXT NOT NULL,
        marketing INTEGER NOT NULL CHECK (marketing IN (0, 1)),
        policy_version TEXT NOT NULL, recorded_at TEXT NOT NULL
      )`);
    }
    database.prepare('INSERT INTO signups (name, phone, marketing, policy_version, recorded_at) VALUES (?, ?, ?, ?, ?)')
      .run(name.trim(), phone, Number(marketing), policyVersion, new Date().toISOString());
    res.status(201).json({ next: '/cake.html' });
  });
}
