// Testy pro lib/discover.ts — auto-discovery aplikací.
// Vytvoří mock adresář s package.json (next/vite/node), spustí discoverApps()
// a ověří, že vrací správný framework + devScript.
// Spustí se: node --test tests/discover.test.mjs
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, mkdirSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';

// Dočasný mock adresář — nikdy nesahá na reálné ~/projects.
const tmp = mkdtempSync(join(tmpdir(), 'launchpad-disc-'));

// Izolované úložiště workspace, ať se test neplete do reálného souboru.
process.env.LAUNCHPAD_WORKSPACES_FILE = join(tmp, 'workspaces.json');

const mod = await import('../lib/discover.ts?v=' + Date.now()).catch(() =>
  import('../lib/discover.ts')
);
const { discoverApps } = mod;

/** Vytvoří aplikaci v mock root s package.json a (volitelně) git init. */
function makeApp(root, name, pkg) {
  const dir = join(root, name);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'package.json'), JSON.stringify(pkg, null, 2));
}

before(() => {
  mkdirSync(tmp, { recursive: true });
});

after(() => {
  rmSync(tmp, { recursive: true, force: true });
});

test('discoverApps: prázdný/missing root vrací prázdné pole', () => {
  assert.deepEqual(discoverApps(join(tmp, 'neexistuje')), []);
});

test('discoverApps: Next.js aplikace → framework=next + port + url', () => {
  makeApp(tmp, 'next-app', {
    name: 'next-app',
    scripts: { dev: 'next dev -p 3100' },
    dependencies: { next: '16.3.1', react: '19' },
  });
  const apps = discoverApps(tmp);
  const app = apps.find((a) => a.dir === 'next-app');
  assert.ok(app, 'next-app měl být nalezen');
  assert.equal(app.framework, 'next');
  assert.equal(app.devScript, 'next dev -p 3100');
  assert.equal(app.port, 3100); // port z --port flag
  assert.equal(app.url, 'http://localhost:3100');
  assert.equal(app.hasPackageJson, true);
});

test('discoverApps: Vite aplikace → framework=vite + default port 5173', () => {
  makeApp(tmp, 'vite-app', {
    name: 'vite-app',
    scripts: { dev: 'vite' },
    dependencies: { vite: '^5' },
  });
  const app = discoverApps(tmp).find((a) => a.dir === 'vite-app');
  assert.ok(app, 'vite-app měl být nalezen');
  assert.equal(app.framework, 'vite');
  assert.equal(app.devScript, 'vite');
  assert.equal(app.port, 5173); // vite default port
});

test('discoverApps: Node (tsx) aplikace → framework=node', () => {
  makeApp(tmp, 'node-app', {
    name: 'node-app',
    scripts: { dev: 'tsx watch src/index.ts' },
    devDependencies: { tsx: '^4' },
  });
  const app = discoverApps(tmp).find((a) => a.dir === 'node-app');
  assert.ok(app, 'node-app měl být nalezen');
  assert.equal(app.framework, 'node');
  assert.equal(app.devScript, 'tsx watch src/index.ts');
});

test('discoverApps: app bez dev skriptu → devScript prázdný, framework=other', () => {
  makeApp(tmp, 'static-app', {
    name: 'static-app',
    scripts: {},
  });
  const app = discoverApps(tmp).find((a) => a.dir === 'static-app');
  assert.ok(app, 'static-app měl být nalezen');
  assert.equal(app.devScript, '');
  assert.equal(app.framework, 'other');
  assert.equal(app.running, false);
});

test('discoverApps: adresář bez package.json se přeskočí', () => {
  const plain = join(tmp, 'not-a-project');
  mkdirSync(plain, { recursive: true });
  writeFileSync(join(plain, 'readme.txt'), 'just a file');
  const apps = discoverApps(tmp);
  assert.ok(!apps.some((a) => a.dir === 'not-a-project'));
});

test('discoverApps: řazení — běžící napřed, pak A–Z (static před next)', () => {
  // static-app (other, abecedně dřív) i next-app — nic neběží, takže A–Z.
  const apps = discoverApps(tmp);
  const names = apps.map((a) => a.dir);
  const sorted = [...names].sort();
  assert.deepEqual(names, sorted);
});
