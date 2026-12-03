import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { createApp } from '../src/server.js';

const ROOT = process.cwd();
const REQUIRED_FILES = [
  'public/index.html',
  'public/js/app.js',
  'public/css/estilos.css',
  'src/server.js',
  'src/db/db.js',
  'src/db/schema.sql',
  'specs/001-publicar-comentarios/requirements.md',
  'specs/001-publicar-comentarios/design.md',
  'specs/001-publicar-comentarios/tasks.md',
  'AGENTS.md',
  'opencode.json',
  '.agent/skills/gestion-comentarios/SKILL.md',
  '.agent/skills/validar-comentario-respuesta/SKILL.md',
  '.github/CODEOWNERS',
  '.github/workflows/ci.yml',
  '.githooks/pre-commit.mjs'
];

for (const rel of REQUIRED_FILES) {
  if (!existsSync(join(ROOT, rel))) {
    console.error(`Artefacto requerido ausente: ${rel}`);
    process.exit(1);
  }
}

const app = createApp({ dbPath: ':memory:' });
try {
  if (!app.server || !app.db || !app.service) {
    throw new Error('createApp() no devolvió { server, db, service }.');
  }

  await new Promise((resolve) => app.server.listen(0, '127.0.0.1', resolve));
  const address = app.server.address();
  const baseUrl = `http://127.0.0.1:${address.port}`;

  const homeRes = await fetch(`${baseUrl}/`);
  assert.equal(homeRes.status, 200, 'GET / debe responder 200');
  assert.ok(
    homeRes.headers.get('content-security-policy')?.includes("default-src 'self'"),
    'GET / debe emitir Content-Security-Policy'
  );
  const html = await homeRes.text();
  assert.ok(html.includes('App de Comentarios'), 'GET / debe servir el HTML principal');

  const apiRes = await fetch(`${baseUrl}/api/comentarios`);
  assert.equal(apiRes.status, 200, 'GET /api/comentarios debe responder 200');
  assert.equal(apiRes.headers.get('cache-control'), 'no-store', 'API debe emitir no-store');
  const payload = await apiRes.json();
  assert.equal(payload.success, true);
  assert.ok(Array.isArray(payload.data));
} finally {
  if (app.server.listening) {
    await new Promise((resolve) => app.server.close(resolve));
  }
  app.db.close();
}

console.log(`✔ build OK: ${REQUIRED_FILES.length} artefactos críticos y smoke HTTP de createApp() verificados.`);
