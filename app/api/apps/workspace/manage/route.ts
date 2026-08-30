import { NextResponse } from 'next/server';
import { assertLocalhost } from '@/lib/guard';
import {
  createWorkspace,
  updateWorkspace,
  deleteWorkspace,
  WorkspaceValidationError,
} from '@/lib/workspaces';
import {
  errorMessage,
  type WorkspaceManageRequest,
} from '@/app/api/apps/types';

export const dynamic = 'force-dynamic';

/**
 * POST — CRUD nad uloženými pracovními prostory.
 * Tělo: { action: 'create' | 'update' | 'delete', name, dirs?, description? }
 */
export async function POST(req: Request) {
  const guard = assertLocalhost(req);
  if (guard) return guard;

  let body: WorkspaceManageRequest = {};
  try { body = (await req.json()) as WorkspaceManageRequest; } catch {}

  const action = body?.action;
  const name = body?.name;
  const dirs = body?.dirs;
  const description = body?.description;

  if (typeof action !== 'string' || typeof name !== 'string') {
    return NextResponse.json(
      { error: 'Chybí action nebo name.' },
      { status: 400 }
    );
  }

  try {
    switch (action) {
      case 'create': {
        const ws = createWorkspace(name, dirs ?? [], description);
        return NextResponse.json({ ok: true, workspace: ws });
      }
      case 'update': {
        const ws = updateWorkspace(name, dirs ?? [], description);
        return NextResponse.json({ ok: true, workspace: ws });
      }
      case 'delete': {
        const removed = deleteWorkspace(name);
        if (!removed) {
          return NextResponse.json(
            { error: `Pracovní prostor "${name}" neexistuje.` },
            { status: 404 }
          );
        }
        return NextResponse.json({ ok: true, removed: name });
      }
      default:
        return NextResponse.json(
          { error: `Neznámá akce: ${action}` },
          { status: 400 }
        );
    }
  } catch (e: unknown) {
    if (e instanceof WorkspaceValidationError) {
      return NextResponse.json({ error: e.message }, { status: 400 });
    }
    return NextResponse.json(
      { error: errorMessage(e) },
      { status: 500 }
    );
  }
}
