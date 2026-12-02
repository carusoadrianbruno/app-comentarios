import { statSync } from 'node:fs';
import { join } from 'node:path';
import { createApp } from '../src/server.js';

const ROOT = process.cwd();
const REQUIRED_FILES = [
  'public/index.html',
  'public/js/app.js',
  'public/css/estilos.css',
  'src/db/schema.sql',
  'specs/001-publicar-comentarios/requirements.md',
  '.github/CODEOWNERS'
];

for (const rel of REQUIRED_FILES) {
  const st = statSync(join(ROOT, rel));
  if (!st.isFile() || st.size === 0) {
    throw new Error(`Archivo requerido ausente o vacío: ${rel}`);
  }
}

if (typeof createApp !== 'function') {
  throw new Error('src/server.js no exporta createApp().');
}

const app = createApp({ dbPath: ':memory:' });
try {
  if (!app.server || !app.db || !app.service) {
    throw new Error('createApp() no devolvió { server, db, service }.');
  }
} finally {
  app.db.close();
}

console.log(`✔ build/verify OK: ${REQUIRED_FILES.length} artefactos clave y createApp() verificados.`);
