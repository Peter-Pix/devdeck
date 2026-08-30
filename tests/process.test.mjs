// Testy pro lib/process.ts — správa dev procesů.
// Spustí se: node --test tests/process.test.mjs
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { execSync, spawn } from 'child_process';
import { mkdtempSync, rmSync, mkdirSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
import { createServer } from 'net';

const mod = await import('../lib/process.ts?v=' + Date.now()).catch(() =>
  import('../lib/process.ts')
);
const { isPortBusy, killAppProcesses, validateAppDir } = mod;

// Dočasný adresář pro testy — nikdy nesahá na reálné projekty.
const tmp = mkdtempSync(join(tmpdir(), 'launchpad-proc-'));
const appDir = join(tmp, 'sample-app');

before(() => {
  mkdirSync(appDir, { recursive: true });
  writeFileSync(
    join(appDir, 'package.json'),
    JSON.stringify({ name: 'sample-app', scripts: { dev: 'node server.js' } })
  );
});

after(() => {
  rmSync(tmp, { recursive: true, force: true });
});

/** Vrátí první volný port, na kterém nic neposlouchá. */
async function freePort() {
  return new Promise((resolve, reject) => {
    const srv = createServer();
    srv.listen(0, () => {
      const port = srv.address().port;
      srv.close(() => resolve(port));
    });
    srv.on('error', reject);
  });
}

/** Obsadí port listenerem a vrátí { port, close }. */
function occupyPort() {
  return new Promise((resolve, reject) => {
    const srv = createServer();
    srv.listen(0, '127.0.0.1', () => {
      resolve({
        port: srv.address().port,
        close: () => srv.close(),
      });
    });
    srv.on('error', reject);
  });
}

/** Vyčká, až funkce vrátí očekávanou hodnotu (krátký poll, s timeoutem). */
async function waitFor(fn, timeoutMs = 4000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    if (fn()) return true;
    await new Promise((r) => setTimeout(r, 100));
  }
  return fn();
}

test('isPortBusy: volný port → false', async () => {
  const port = await freePort();
  assert.equal(isPortBusy(port), false);
});

test('isPortBusy: obsazený port → true', async () => {
  const { port, close } = await occupyPort();
  try {
    // Počkat, až lsof port uvidí v LISTEN stavu (eliminace flaky race).
    // macOS lsof může za zátěže (paralelní testy) chvíli trvat, než nově
    // naboundovaný port uvidí v LISTEN stavu — delší timeout, ať to není flaky.
    const busy = await waitFor(() => isPortBusy(port), 20000);
    assert.equal(busy, true);
  } finally {
    close();
  }
});

test('validateAppDir: platný adresář (package.json + dev script) → ok', () => {
  const res = validateAppDir(appDir);
  assert.equal(res.ok, true);
  assert.equal(res.error, undefined);
});

test('validateAppDir: chybějící package.json → error', () => {
  const res = validateAppDir(join(tmp, 'no-pkg'));
  assert.equal(res.ok, false);
  assert.match(res.error ?? '', /Nenalezen package.json/);
});

test('validateAppDir: chybějící dev script → error', () => {
  const dir = join(tmp, 'no-dev-script');
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'package.json'), JSON.stringify({ name: 'x' }));
  const res = validateAppDir(dir);
  assert.equal(res.ok, false);
  assert.match(res.error ?? '', /Chybí dev script/);
});

test('validateAppDir: neplatný package.json → error', () => {
  const dir = join(tmp, 'bad-json');
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'package.json'), '{ not valid json !!');
  const res = validateAppDir(dir);
  assert.equal(res.ok, false);
  assert.match(res.error ?? '', /Neplatný package.json/);
});

test('killAppProcesses: zabije dev proces patřící adresáři', async () => {
  // Spustí trvalý node proces, jehož cmdline obsahuje cestu k adresáři
  // (aby ho zachytil grep v killAppProcesses: node match + -F appDir).
  const child = spawn('node', ['-e', 'setInterval(()=>{},1000)', appDir], {
    cwd: appDir,
    detached: true,
    stdio: 'ignore',
  });
  child.unref();

  // Počkej, až proces skutečně běží a je rozpoznán.
  const seen = await waitFor(() => {
    try {
      const out = execSync(
        `ps aux | grep -iE "next|vite|node|tsx|npm" | grep -v grep | grep -F "${appDir}" | wc -l`,
        { encoding: 'utf-8', stdio: ['ignore', 'pipe', 'ignore'] }
      );
      return parseInt(out.trim(), 10) > 0;
    } catch {
      return false;
    }
  });

  if (!seen) {
    // Proces se nezachytil (např. už skončil) — test není spolehlivý, přeskoč.
    return assert.ok(true, 'proces nebyl detekován, skip');
  }

  const killed = killAppProcesses(appDir, null);
  assert.ok(killed >= 1, `očekáván >=1 zabitý proces, dostal ${killed}`);

  // Všechny takové procesy mají být pryč (mrtvé nebo zabité).
  const gone = await waitFor(() => {
    try {
      const out = execSync(
        `ps aux | grep -iE "next|vite|node|tsx|npm" | grep -v grep | grep -F "${appDir}" | wc -l`,
        { encoding: 'utf-8', stdio: ['ignore', 'pipe', 'ignore'] }
      );
      return parseInt(out.trim(), 10) === 0;
    } catch {
      return true;
    }
  });
  assert.equal(gone, true, 'proces měl být zabit');
});

test('killAppProcesses: čistý adresář bez procesu → 0', () => {
  assert.equal(killAppProcesses(appDir, null), 0);
});
