import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = process.cwd();
const SPEC_PATH = join(ROOT, 'specs/001-publicar-comentarios/requirements.md');
const TESTS_DIR = join(ROOT, 'tests');
const RUN_ALL_PATH = join(TESTS_DIR, 'run_all.js');
const REQ_RE = /\b(?:RN-\d+|F-(?:COM|RES|MOD)-\d+)\b/g;

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const specContent = readFileSync(SPEC_PATH, 'utf8');
const requirementIds = [...new Set(specContent.match(REQ_RE) ?? [])].sort();

if (requirementIds.length === 0) {
  console.error('No se encontraron IDs de requisitos en requirements.md.');
  process.exit(1);
}

const runAllContent = readFileSync(RUN_ALL_PATH, 'utf8');
const executedNames = [...runAllContent.matchAll(/import\s*\(\s*['"]\.\/([^'"]+)['"]\s*\)/g)].map(
  (m) => m[1]
);

if (executedNames.length === 0) {
  console.error('No se detectaron suites importadas en tests/run_all.js.');
  process.exit(1);
}

const allTestScripts = readdirSync(TESTS_DIR, { withFileTypes: true })
  .filter((e) => e.isFile() && /^test_.*\.(?:js|mjs)$/i.test(e.name))
  .map((e) => e.name)
  .sort();

const unexecuted = allTestScripts.filter((name) => !executedNames.includes(name));
if (unexecuted.length > 0) {
  console.error(`Suites huérfanas sin ejecutar en tests/run_all.js: ${unexecuted.join(', ')}`);
  process.exit(1);
}

const executedSuites = executedNames.map((name) => {
  const fullPath = join(TESTS_DIR, name);
  if (!existsSync(fullPath)) {
    console.error(`Suite declarada en tests/run_all.js no encontrada: tests/${name}`);
    process.exit(1);
  }
  return { name, content: readFileSync(fullPath, 'utf8') };
});

const missing = [];
console.log('Verificando trazabilidad SDD (requirements.md -> suites ejecutadas en run_all.js):');
for (const id of requirementIds) {
  const re = new RegExp(`\\b${escapeRegex(id)}\\b`);
  const matches = executedSuites.filter((suite) => re.test(suite.content)).map((suite) => suite.name);
  if (matches.length === 0) {
    missing.push(id);
    console.error(`  ✖ ${id}: sin cobertura referenciada en suites activas.`);
  } else {
    console.log(`  ✔ ${id}: verificado en ${matches.join(', ')}`);
  }
}

if (missing.length > 0) {
  console.error(`Cobertura SDD incompleta. Faltan: ${missing.join(', ')}`);
  process.exit(1);
}

console.log(`✔ check:sdd OK: ${requirementIds.length}/${requirementIds.length} requisitos cubiertos en ${executedSuites.length} suites activas.`);
