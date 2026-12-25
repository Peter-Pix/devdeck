#!/usr/bin/env node
/**
 * devdeck CLI — spustí Devdeck dashboard (Next.js) na localhostu.
 *
 *   npx @peterpix/devdeck            # port 3005, root ~/projects
 *   npx @peterpix/devdeck -p 4000    # vlastní port
 *   npx @peterpix/devdeck --root ~/code --no-open
 *
 * Balíček z npm veze hotový build, takže start je okamžitý. Buildit se smí jen
 * z klonu (mimo node_modules) — Next neumí zkompilovat vlastní zdroje uvnitř
 * node_modules (Turbopack panic i webpack SWC fail).
 */
import { createRequire } from 'node:module';
import { spawn, spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { createConnection } from 'node:net';
import { dirname, join, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const PKG_ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const PKG = require(join(PKG_ROOT, 'package.json'));
const DEFAULT_PORT = 3005;
const LOOPBACK_HOST = '127.0.0.1';

const HELP = `devdeck ${PKG.version} — your local dev apps on one deck

Usage
  devdeck [options]

Options
  -p, --port <n>    Port to run on (default ${DEFAULT_PORT}; auto-picks a free one if busy)
  -r, --root <dir>  Folder to scan for apps (default $DEVDECK_ROOT or ~/projects)
      --no-open     Don't open the browser
  -v, --version     Print version
  -h, --help        Print this help

Env
  DEVDECK_ROOT              Default projects folder
  DEVDECK_WORKSPACES_FILE   Where saved workspaces live (default .devdeck-workspaces.json)
`;

function parseArgs(argv) {
  const opts = { port: null, root: null, open: true };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '-h' || a === '--help') {
      console.log(HELP);
      process.exit(0);
    }
    if (a === '-v' || a === '--version') {
      console.log(PKG.version);
      process.exit(0);
    }
    if (a === '--no-open') {
      opts.open = false;
      continue;
    }
    if (a === '-p' || a === '--port') {
      const v = argv[++i];
      const n = Number.parseInt(v ?? '', 10);
      if (!Number.isInteger(n) || n < 1 || n > 65535) {
        fail(`Invalid port: ${v ?? '(missing)'}`);
      }
      opts.port = n;
      continue;
    }
    if (a === '-r' || a === '--root') {
      const v = argv[++i];
      if (!v) fail('Missing value for --root');
      opts.root = v;
      continue;
    }
    if (a.startsWith('--port=')) {
      opts.port = Number.parseInt(a.slice(7), 10);
      continue;
    }
    if (a.startsWith('--root=')) {
      opts.root = a.slice(7);
      continue;
    }
    fail(`Unknown option: ${a}\n\n${HELP}`);
  }
  return opts;
}

function fail(msg) {
  console.error(`\n  devdeck: ${msg}\n`);
  process.exit(1);
}

/** Vrací true, pokud je port obsazený. */
function portBusy(port) {
  return new Promise((resolve) => {
    const sock = createConnection({ port, host: LOOPBACK_HOST });
    const done = (busy) => {
      sock.destroy();
      resolve(busy);
    };
    sock.setTimeout(400);
    sock.once('connect', () => done(true));
    sock.once('timeout', () => done(false));
    sock.once('error', () => done(false));
  });
}

async function pickPort(preferred) {
  if (!Number.isInteger(preferred) || preferred < 1 || preferred > 65535) {
    preferred = DEFAULT_PORT;
  }
  for (let p = preferred; p < preferred + 40 && p <= 65535; p++) {
    if (!(await portBusy(p))) return p;
  }
  fail(`No free port in range ${preferred}–${preferred + 39}`);
}

function resolveNextBin() {
  try {
    return require.resolve('next/dist/bin/next');
  } catch {
    fail('Next.js not found. Run `npm install` first, or use `npx @peterpix/devdeck`.');
  }
}

function ensureBuilt() {
  if (existsSync(join(PKG_ROOT, '.next', 'BUILD_ID'))) return;

  // Balíček z npm už build veze. Buildit se smí jen z klonu (mimo node_modules) —
  // Next odmítá kompilovat zdrojáky uvnitř node_modules.
  if (PKG_ROOT.includes(`${sep}node_modules${sep}`)) {
    fail(
      'This install is missing its build output (.next).\n' +
        '  Reinstall the package, or run it from a git clone instead:\n' +
        '    git clone https://github.com/Peter-Pix/devdeck && cd devdeck && npm install && npm run dev'
    );
  }

  console.log('\n  devdeck: no build found — building (this takes ~30–60 s, only once)…\n');
  const r = spawnSync(process.execPath, [resolveNextBin(), 'build'], {
    cwd: PKG_ROOT,
    stdio: 'inherit',
    env: { ...process.env, NEXT_TELEMETRY_DISABLED: '1' },
  });
  if (r.status !== 0) fail('Build failed — see the output above.');
}

function waitForServer(port, timeoutMs = 45_000) {
  const deadline = Date.now() + timeoutMs;
  return new Promise((resolve) => {
    const tick = async () => {
      if (await portBusy(port)) return resolve(true);
      if (Date.now() > deadline) return resolve(false);
      setTimeout(tick, 250);
    };
    tick();
  });
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));

  if (opts.root) process.env.DEVDECK_ROOT = opts.root;
  const root = process.env.DEVDECK_ROOT || join(process.env.HOME || '', 'projects');
  if (!existsSync(root)) {
    console.warn(`  devdeck: warning — projects folder does not exist: ${root}`);
  }

  const envPort = process.env.PORT ? Number.parseInt(process.env.PORT, 10) : null;
  const port = await pickPort(opts.port ?? (Number.isInteger(envPort) ? envPort : DEFAULT_PORT));
  if (opts.port && port !== opts.port) {
    console.log(`  devdeck: port ${opts.port} is busy, using ${port} instead`);
  }

  ensureBuilt();

  const child = spawn(process.execPath, [resolveNextBin(), 'start', '-H', LOOPBACK_HOST, '-p', String(port)], {
    cwd: PKG_ROOT,
    stdio: 'inherit',
    env: { ...process.env, NEXT_TELEMETRY_DISABLED: '1' },
  });

  const url = `http://${LOOPBACK_HOST}:${port}`;
  const ready = await waitForServer(port);
  if (ready) {
    console.log(`\n  ▶  devdeck running at ${url}`);
    console.log(`     scanning ${root}\n`);
    if (opts.open && process.platform === 'darwin') {
      spawn('open', [url], { stdio: 'ignore', detached: true }).unref();
    }
  } else {
    console.error(`\n  devdeck: server did not come up on ${url} — check the output above\n`);
  }

  const shutdown = (sig) => {
    if (!child.killed) child.kill(sig);
  };
  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));

  child.on('exit', (code) => process.exit(code ?? 0));
}

main().catch((err) => fail(err?.message ?? String(err)));
