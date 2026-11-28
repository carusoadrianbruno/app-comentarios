import { DatabaseSync } from 'node:sqlite';

export function initDb(path = ':memory:') {
  const db = new DatabaseSync(path);
  db.exec(`
    CREATE TABLE IF NOT EXISTS comentarios (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      autor TEXT NOT NULL,
      contenido TEXT NOT NULL,
      fecha TEXT NOT NULL,
      parent_id INTEGER,
      FOREIGN KEY (parent_id) REFERENCES comentarios(id) ON DELETE CASCADE
    );
  `);
  return db;
}
