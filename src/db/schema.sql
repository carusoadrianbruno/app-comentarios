CREATE TABLE IF NOT EXISTS comentarios (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  autor TEXT NOT NULL CHECK(length(trim(autor)) BETWEEN 1 AND 80),
  contenido TEXT NOT NULL CHECK(length(trim(contenido)) BETWEEN 1 AND 500),
  fecha TEXT NOT NULL,
  parent_id INTEGER REFERENCES comentarios(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_comentarios_parent ON comentarios(parent_id);
CREATE INDEX IF NOT EXISTS idx_comentarios_fecha_id ON comentarios(fecha DESC, id DESC);
