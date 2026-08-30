/**
 * Sdílené typy pro API routes pod `/api/apps/*`.
 * Používá je `start`, `kill` a `workspace` route, aby se vyhnuly `any`.
 */

/** Typický request na start/kill jedné aplikace: `{ dir: string }`. */
export interface StartRequest {
  dir: string;
}

/**
 * Request pro workspace routes.
 * Dvě vstupní formy:
 *  - `{ dirs: string[] }` — přímé adresáře (ad-hoc)
 *  - `{ name: string }`   — název uloženého workspace
 */
export interface WorkspaceRequest {
  dirs?: string[];
  name?: string;
}

/**
 * Request pro workspace CRUD route (`/api/apps/workspace/manage`).
 * Liší se od `WorkspaceRequest` (spouštění) — nese CRUD akci + definici prostoru.
 */
export interface WorkspaceManageRequest {
  /** CRUD akce: create | update | delete */
  action?: 'create' | 'update' | 'delete' | string;
  /** Název pracovního prostoru */
  name?: string;
  /** Relativní adresáře aplikací (create/update) */
  dirs?: string[];
  /** Volitelný popis prostoru (create/update) */
  description?: string;
}

/** Jedna položka výsledku workspace operace (per adresář). */
export interface WorkspaceResultItem {
  ok: boolean;
  /** adresář se nepodařilo spustit/zastavit */
  error?: string;
  /** aplikace už běžela */
  alreadyRunning?: boolean;
  /** aplikace byla nově spuštěna */
  started?: boolean;
  /** cesta k log souboru */
  log?: string;
  /** PID nově spuštěného procesu */
  pid?: number | undefined;
  /** procesy byly ukončeny */
  killed?: boolean;
  /** počet ukončených procesů */
  pids?: number;
  /** aplikace nebyla spuštěna (kill) */
  alreadyStopped?: boolean;
  /** URL běžící aplikace */
  url?: string | null;
}

/** Odpověď workspace POST/DELETE route: `{ ok, results }`. */
export interface WorkspaceResponse {
  ok: boolean;
  results: Record<string, WorkspaceResultItem>;
}

/** Odpověď /api/apps/start (per aplikace). */
export interface StartResult {
  ok: boolean;
  started?: boolean;
  alreadyRunning?: boolean;
  dir?: string;
  log?: string;
  pid?: number | undefined;
  url?: string | null;
  error?: string;
}

/** Odpověď /api/apps/kill (per aplikace). */
export interface DeleteResult {
  ok: boolean;
  killed?: boolean;
  alreadyStopped?: boolean;
  dir?: string;
  pids?: number;
  error?: string;
}

/**
 * Bezpečně převede neznámou chybu na čitelný string pro API odpovědi.
 * Pokrývá `Error`, objekty s `message`, stringy i `null`/`undefined`.
 */
export function errorMessage(err: unknown): string {
  if (err instanceof Error) return err.message;
  if (typeof err === 'string') return err;
  if (err && typeof err === 'object' && 'message' in err) {
    const m = (err as { message: unknown }).message;
    if (typeof m === 'string') return m;
  }
  return 'Neznámá chyba';
}
