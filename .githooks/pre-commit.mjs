import { execFileSync } from 'node:child_process';

const SECRET_RE = new RegExp(
  [
    'sk-[A-Za-z0-9_-]{10,}',
    'ghp_[A-Za-z0-9]{20,}',
    'github_pat_[A-Za-z0-9_]{20,}',
    'AKIA[0-9A-Z]{16}',
    '[\'"]?(?:password|passwd|secret|db_pass|api[_-]?key|token)[\'"]?\\s*[:=](?!=)(?![ \\t]*(?:\\$\\{\\{\\s*secrets\\.[A-Za-z0-9_]+\\s*\\}\\}|process\\.env\\.[A-Za-z0-9_]+|null|undefined|$)[ \\t;,"\'\\r\\n]*$)',
    '-----BEGIN [A-Z ]*PRIVATE KEY',
    '(?:postgres(?:ql)?|mysql|mongodb(?:\\+srv)?):\\/\\/'
  ].join('|'),
  'i'
);

const ENV_FILE_RE = /(^|\/)\.env(\.|$)/i;
const DB_FILE_RE = /\.db$/i;
const MIGRATION_RE = /^src\/db\/migrations\//;

const rawFiles = execFileSync(
  'git',
  ['diff', '--cached', '--name-only', '--diff-filter=ACMR', '-z'],
  { encoding: 'utf8' }
);

const files = rawFiles.split('\0').filter(Boolean);
const errors = [];

for (const file of files) {
  const normalized = file.replace(/\\/g, '/');

  if (ENV_FILE_RE.test(normalized)) {
    errors.push(`Archivo de entorno bloqueado: ${normalized}`);
    continue;
  }

  if (DB_FILE_RE.test(normalized)) {
    errors.push(`Archivo de base de datos SQLite bloqueado: ${normalized}`);
    continue;
  }

  if (MIGRATION_RE.test(normalized) && process.env.MIGRACION_APROBADA !== '1') {
    errors.push(
      `Cambio en migración DDL bloqueado (${normalized}). Requiere revisión humana y MIGRACION_APROBADA=1.`
    );
  }

  if (
    normalized.startsWith('TAREAS - RECURSOS/') ||
    normalized === '.githooks/pre-commit.mjs'
  ) {
    continue;
  }

  const diff = execFileSync(
    'git',
    ['diff', '--cached', '--unified=0', '--', file],
    { encoding: 'utf8' }
  );

  for (const line of diff.split(/\r?\n/)) {
    if (!line.startsWith('+') || line.startsWith('+++')) {
      continue;
    }
    const added = line.slice(1);
    if (SECRET_RE.test(added)) {
      errors.push(`Posible secreto detectado en líneas agregadas de ${normalized}.`);
      break;
    }
  }
}

if (errors.length > 0) {
  console.error('[HITL pre-commit] Commit rechazado:');
  for (const err of errors) {
    console.error(`  - ${err}`);
  }
  process.exit(1);
}
