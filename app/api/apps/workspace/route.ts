import { NextResponse } from 'next/server';
import { spawn } from 'child_process';
import { openSync } from 'fs';
import { join } from 'path';
import { discoverApps } from '@/lib/discover';
import { assertLocalhost } from '@/lib/guard';
import { resolveRoot } from '@/lib/root';
import { loadWorkspaces, type Workspace } from '@/lib/workspaces';
import { killAppProcesses, validateAppDir } from '@/lib/process';
import {
  errorMessage,
  type WorkspaceRequest,
  type WorkspaceResponse,
  type WorkspaceResultItem,
} from '@/app/api/apps/types';

export const dynamic = 'force-dynamic';

/** Načte a zpracuje tělo requestu na WorkspaceRequest (dirs NEBO name). */
function parseWorkspaceRequest(body: unknown): {
  dirs?: string[];
  name?: string;
} {
  if (body && typeof body === 'object') {
    const b = body as WorkspaceRequest;
    if (Array.isArray(b.dirs)) return { dirs: b.dirs };
    if (typeof b.name === 'string') return { name: b.name };
  }
  return {};
}

/**
 * POST — spustí pracovní prostor (set adresářů) jedním klikem.
 * Tělo: { dirs: string[] } nebo { name: string } (pro uložený prostor).
 */
export async function POST(req: Request) {
  const guard = assertLocalhost(req);
  if (guard) return guard;

  let raw: unknown = {};
  try { raw = await req.json(); } catch {}

  const body = parseWorkspaceRequest(raw);
  const root = resolveRoot(req);
  const apps = discoverApps(root);
  const results: WorkspaceResponse['results'] = {};

  // Podpora dvou vstupních forem: přímé adresáře NEBO název uloženého prostoru.
  let dirs: string[] = [];
  if (body.dirs) {
    dirs = body.dirs;
  } else if (body.name) {
    const saved = loadWorkspaces().workspaces.find((w: Workspace) => w.name === body.name);
    if (!saved) {
      return NextResponse.json(
        { error: `Pracovní prostor "${body.name}" neexistuje.` },
        { status: 404 }
      );
    }
    dirs = saved.dirs;
  } else {
    return NextResponse.json({ error: 'Chybí dirs nebo name' }, { status: 400 });
  }

  if (dirs.length === 0) {
    return NextResponse.json({ error: 'Seznam adresářů je prázdný' }, { status: 400 });
  }

  for (const dir of dirs) {
    const appPath = join(root, dir);
    const validation = validateAppDir(appPath);
    if (!validation.ok) {
      results[dir] = { ok: false, error: validation.error };
      continue;
    }

    const app = apps.find((a) => a.dir === dir);
    if (app?.running) {
      results[dir] = { ok: true, alreadyRunning: true, url: app.url };
      continue;
    }

    try {
      const logPath = join(appPath, '.launchpad.log');
      const logFd = openSync(logPath, 'a');
      const child = spawn('npm', ['run', 'dev'], {
        cwd: appPath,
        detached: true,
        stdio: ['ignore', logFd, logFd],
        env: { ...process.env },
      });
      child.unref();
      results[dir] = { ok: true, started: true, log: logPath, pid: child.pid };
    } catch (e: unknown) {
      results[dir] = { ok: false, error: errorMessage(e) };
    }
  }

  return NextResponse.json({ ok: true, results });
}

/**
 * DELETE — zastaví pracovní prostor (všechny běžící procesy v něm).
 * Tělo: { dirs: string[] } nebo { name: string } (pro uložený prostor).
 */
export async function DELETE(req: Request) {
  const guard = assertLocalhost(req);
  if (guard) return guard;

  let raw: unknown = {};
  try { raw = await req.json(); } catch {}

  const body = parseWorkspaceRequest(raw);
  const root = resolveRoot(req);
  const apps = discoverApps(root);
  const results: WorkspaceResponse['results'] = {};

  let dirs: string[] = [];
  if (body.dirs) {
    dirs = body.dirs;
  } else if (body.name) {
    const saved = loadWorkspaces().workspaces.find((w: Workspace) => w.name === body.name);
    if (!saved) {
      return NextResponse.json(
        { error: `Pracovní prostor "${body.name}" neexistuje.` },
        { status: 404 }
      );
    }
    dirs = saved.dirs;
  } else {
    return NextResponse.json({ error: 'Chybí dirs nebo name' }, { status: 400 });
  }

  if (dirs.length === 0) {
    return NextResponse.json({ error: 'Seznam adresářů je prázdný' }, { status: 400 });
  }

  for (const dir of dirs) {
    const appPath = join(root, dir);
    const validation = validateAppDir(appPath);
    if (!validation.ok) {
      results[dir] = { ok: false, error: validation.error };
      continue;
    }

    const app = apps.find((a) => a.dir === dir);
    const killed = killAppProcesses(appPath, app?.port ?? null);
    const item: WorkspaceResultItem = {
      ok: true,
      killed: killed > 0,
      pids: killed,
      alreadyStopped: killed === 0 && !app?.running,
    };
    results[dir] = item;
  }

  return NextResponse.json({ ok: true, results });
}

/**
 * GET — vrátí seznam uložených pracovních prostorů + seznam pracovních
 * prostorů deklarovaných v package.json (ty, co nejsou v uložišti).
 *
 * Použito UI pro "Spravovat pracovní prostory".
 */
export async function GET() {
  const saved = loadWorkspaces();
  return NextResponse.json({
    saved: saved.workspaces,
    count: saved.workspaces.length,
  });
}
