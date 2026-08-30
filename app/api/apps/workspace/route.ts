import { NextResponse } from 'next/server';
import { spawn } from 'child_process';
import { existsSync, openSync } from 'fs';
import { join } from 'path';
import { discoverApps } from '@/lib/discover';
import { assertLocalhost } from '@/lib/guard';
import { resolveRoot } from '@/lib/root';
import { loadWorkspaces, type Workspace } from '@/lib/workspaces';
import { killAppProcesses, validateAppDir } from '@/lib/process';

export const dynamic = 'force-dynamic';

/**
 * POST — spustí pracovní prostor (set adresářů) jedním klikem.
 * Tělo: { dirs: string[] } nebo { name: string } (pro uložený prostor).
 */
export async function POST(req: Request) {
  const guard = assertLocalhost(req);
  if (guard) return guard;

  let body: any = {};
  try { body = await req.json(); } catch {}

  const root = resolveRoot(req);
  const apps = discoverApps(root);
  const results: Record<string, any> = {};

  // Podpora dvou vstupních forem: přímé adresáře NEBO název uloženého prostoru.
  let dirs: string[] = [];
  if (Array.isArray(body?.dirs)) {
    dirs = body.dirs;
  } else if (typeof body?.name === 'string') {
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
    } catch (e: any) {
      results[dir] = { ok: false, error: e.message };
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

  let body: any = {};
  try { body = await req.json(); } catch {}

  const root = resolveRoot(req);
  const apps = discoverApps(root);
  const results: Record<string, any> = {};

  let dirs: string[] = [];
  if (Array.isArray(body?.dirs)) {
    dirs = body.dirs;
  } else if (typeof body?.name === 'string') {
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
    results[dir] = {
      ok: true,
      killed: killed > 0,
      pids: killed,
      alreadyStopped: killed === 0 && !app?.running,
    };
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
