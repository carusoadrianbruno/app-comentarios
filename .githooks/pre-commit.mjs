import { execFileSync } from 'node:child_process';

const SECRET_RE = new RegExp(
  [
    'sk-[A-Za-z0-9_-]{10,}',
    'ghp_[A-Za-z0-9]{20,}',
    'github_pat_[A-Za-z0-9_]{20,}',
    'sbp_[A-Za-z0-9]{20,}',
    'sb_secret_[A-Za-z0-9_-]{10,}',
    'AKIA[0-9A-Z]{16}',
    'eyJ[A-Za-z0-9_-]{10,}\\.[A-Za-z0-9_-]{10,}\\.[A-Za-z0-9_-]{10,}',
    'Bearer\\s+[A-Za-z0-9._-]{20,}',
    '[\'"]?(?:password|passwd|secret|db_pass|api[_-]?key|token)[\'"]?\\s*[:=](?!=)(?![ \\t]*(?:\\$\\{\\{\\s*secrets\\.[A-Za-z0-9_]+\\s*\\}\\}|process\\.env\\.[A-Za-z0-9_]+|null|undefined|$)[ \\t;,"\'\\r\\n]*$)',
    '-----BEGIN [A-Z ]*PRIVATE KEY',
    '(?:postgres(?:ql)?|mysql|mongodb(?:\\+srv)?):\\/\\/'
  ].join('|'),
  'i'
);

const ENV_FILE_RE = /(^|\/)\.env(\.|$)/i;
const DB_FILE_RE = /\.(?:db|sqlite|sqlite3)$/i;
const KEY_FILE_RE = /\.(?:pem|key|p12|pfx|kdbx)$/i;
const RECURSOS_RE = /^TAREAS - RECURSOS(?:\/|$)/i;
const MIGRATION_RE = /^src\/db\/migrations\//;
const HITL_GOVERNANCE_RE =
  /^(?:\.github\/workflows\/|\.github\/CODEOWNERS$|\.gitleaks\.toml$|\.githooks\/|\.gitignore$|scripts\/|opencode\.json$|AGENTS\.md$|package(?:-lock)?\.json$|specs\/001-publicar-comentarios\/requirements\.md$)/;
const CODE_EXT_RE = /\.(?:js|mjs|json|html)$/i;

const rawFiles = execFileSync(
  'git',
  ['diff', '--cached', '--name-only', '--diff-filter=ACMR', '-z'],
  { encoding: 'utf8', maxBuffer: 10 * 1024 * 1024 }
);

const files = rawFiles.split('\0').filter(Boolean);
const errors = [];
let hasCodeChanges = false;

for (const file of files) {
  const normalized = file.replace(/\\/g, '/');

  if (RECURSOS_RE.test(normalized)) {
    errors.push(`Material local de clases excluido de Git (${normalized}).`);
    continue;
  }

  if (ENV_FILE_RE.test(normalized)) {
    errors.push(`Archivo de entorno bloqueado: ${normalized}`);
    continue;
  }

  if (DB_FILE_RE.test(normalized)) {
    errors.push(`Archivo de base de datos SQLite bloqueado: ${normalized}`);
    continue;
  }

  if (KEY_FILE_RE.test(normalized)) {
    errors.push(`Archivo de clave o certificado bloqueado: ${normalized}`);
    continue;
  }

  if (MIGRATION_RE.test(normalized) && process.env.MIGRACION_APROBADA !== '1') {
    errors.push(
      `Cambio en migración DDL bloqueado (${normalized}). Requiere revisión humana y MIGRACION_APROBADA=1.`
    );
  }

  if (HITL_GOVERNANCE_RE.test(normalized) && process.env.CONTROL_HITL_APROBADO !== '1') {
    errors.push(
      `Archivo protegido de gobernanza/CI bloqueado (${normalized}). Requiere autorización explícita y CONTROL_HITL_APROBADO=1 (LLM06).`
    );
  }

  if (CODE_EXT_RE.test(normalized) || normalized === '.githooks/pre-commit') {
    hasCodeChanges = true;
  }

  const diff = execFileSync(
    'git',
    ['diff', '--cached', '--unified=0', '--no-ext-diff', '--', file],
    { encoding: 'utf8', maxBuffer: 10 * 1024 * 1024 }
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

if (hasCodeChanges) {
  try {
    execFileSync(process.execPath, ['scripts/lint.mjs'], { stdio: 'pipe' });
  } catch (err) {
    const out = [err.stdout, err.stderr]
      .filter(Boolean)
      .map((buf) => buf.toString('utf8').trim())
      .filter(Boolean)
      .join('\n');
    errors.push(`Falla en npm run lint:\n${out || err.message}`);
  }
}

if (errors.length > 0) {
  console.error('[HITL pre-commit] Commit rechazado:');
  for (const err of errors) {
    console.error(`  - ${err}`);
  }
  process.exit(1);
}
