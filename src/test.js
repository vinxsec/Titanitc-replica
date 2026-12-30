import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const rootDir = path.resolve(path.dirname(__filename), '..');

const requiredFiles = [
  'index.html',
  'package.json',
  'webpack.config.js',
  'eslint.config.js',
  'src/main.js',
  'src/ocean.js',
  'src/hull.js',
  'src/buoyancy.js',
  'src/decks.js',
  'src/details.js',
];

function run(cmd, args) {
  return execFileSync(cmd, args, {
    cwd: rootDir,
    stdio: 'pipe',
    encoding: 'utf8',
  });
}

for (const file of requiredFiles) {
  assert.equal(fs.existsSync(path.join(rootDir, file)), true, `Missing required file: ${file}`);
}

const jsTargets = [
  'webpack.config.js',
  'eslint.config.js',
  ...fs
    .readdirSync(path.join(rootDir, 'src'))
    .filter((name) => name.endsWith('.js'))
    .map((name) => path.join('src', name)),
];

for (const file of jsTargets) {
  run(process.execPath, ['--check', file]);
}

const mainSource = fs.readFileSync(path.join(rootDir, 'src/main.js'), 'utf8');
assert.doesNotMatch(mainSource, /superstructure\.js/, 'Stale superstructure.js import in src/main.js');
assert.doesNotMatch(mainSource, /\.\.\/details\.js/, 'Stale ../details.js import in src/main.js');

const moduleExports = [
  ['src/ocean.js', /\bexport\s+(?:async\s+)?function\s+createOcean\b/],
  ['src/hull.js', /\bexport\s+(?:async\s+)?function\s+createHull\b/],
  ['src/decks.js', /\bexport\s+(?:async\s+)?function\s+createSuperstructure\b/],
  ['src/details.js', /\bexport\s+(?:async\s+)?function\s+createDetails\b/],
  ['src/buoyancy.js', /\bexport\s+(?:async\s+)?function\s+createBuoyancyController\b/],
];

for (const [file, pattern] of moduleExports) {
  const source = fs.readFileSync(path.join(rootDir, file), 'utf8');
  assert.match(source, pattern, `Missing expected export in ${file}`);
}

run(path.join(rootDir, 'node_modules/.bin/eslint'), ['.']);
run(path.join(rootDir, 'node_modules/.bin/webpack'), ['--mode', 'production']);

const distDir = path.join(rootDir, 'dist');
assert.equal(fs.existsSync(distDir), true, 'Missing dist/ directory after build');
const distFiles = fs.readdirSync(distDir);
assert.ok(distFiles.includes('index.html'), 'Missing dist/index.html after build');
assert.ok(
  distFiles.some((name) => /^bundle.*\.js$/.test(name)),
  'Missing bundle JS in dist/ after build',
);

console.log(
  'PASS: files, syntax, imports, exports, eslint, production build, and dist artifacts all clean.',
);