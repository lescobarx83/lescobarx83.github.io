import fs from 'node:fs';
import path from 'node:path';
import initSqlJs from 'sql.js';

const root = process.cwd();
const sqlFile = path.join(root, 'arenai', 'data', 'schema-and-seed.sql');
const outDb = path.join(root, 'arenai', 'data', 'arenai.sqlite');
const libDir = path.join(root, 'arenai', 'lib');
const wasmSrcDir = path.join(root, 'node_modules', 'sql.js', 'dist');

fs.mkdirSync(path.dirname(outDb), { recursive: true });
fs.mkdirSync(libDir, { recursive: true });

// Copy sql-wasm.js and sql-wasm.wasm locally so /arenai/ remains 100% self-hosted
for (const fileName of ['sql-wasm.js', 'sql-wasm.wasm']) {
  const src = path.join(wasmSrcDir, fileName);
  const dst = path.join(libDir, fileName);
  if (!fs.existsSync(src)) {
    throw new Error(`Missing sql.js asset: ${src}`);
  }
  fs.copyFileSync(src, dst);
}

const SQL = await initSqlJs({
  locateFile: (file) => path.join(wasmSrcDir, file)
});

const db = new SQL.Database();
const schemaAndSeedSql = fs.readFileSync(sqlFile, 'utf8');
db.exec(schemaAndSeedSql);

const tables = [
  'institution',
  'classroom',
  'section',
  'user',
  'professor_profile',
  'student_profile',
  'user_section',
  'subject',
  'topic',
  'topic_father_son_relation',
  'topic_resource',
  'class_session',
  'quiz',
  'quiz_question',
  'assignment',
  'student_topic_score',
  'battle_minigame'
];

const summary = {};
for (const tbl of tables) {
  const res = db.exec(`SELECT COUNT(*) AS count FROM "${tbl}"`);
  const count = res[0]?.values?.[0]?.[0] ?? 0;
  summary[tbl] = count;
  if (count === 0) {
    throw new Error(`Expected non-empty seed data for table "${tbl}"`);
  }
}

const binaryArray = db.export();
fs.writeFileSync(outDb, Buffer.from(binaryArray));
db.close();

console.log(`Built ${path.relative(root, outDb)} (${Math.round(binaryArray.length / 1024)} KB)`);
console.log('Table row counts:', JSON.stringify(summary, null, 2));
