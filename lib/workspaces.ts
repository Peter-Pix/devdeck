import { readFileSync, writeFileSync, existsSync, renameSync, mkdirSync } from 'fs';
import { join, dirname } from 'path';

/**
 * Perzistentní úložiště vlastních (uživatelsky definovaných) pracovních prostorů.
 *
 * Na rozdíl od `package.json.launchpad.workspaces`, který vyžaduje úpravu
 * každého projektu, tahle tabulka umožňuje definovat sestavy aplikací
 * jednou a spouštět je jedním klikem — bez zásahu do cizích repozitářů.
 *
 * Úložiště je JSON soubor na cestě `LAUNCHPAD_WORKSPACES_FILE` nebo
 * výchozí `<cwd>/.launchpad-workspaces.json`. Atomický zápis přes
 * dočasný soubor + rename, aby se zabránilo poškození při souběhu.
 */

export interface Workspace {
  /** Název pracovního prostoru (unikátní, case-sensitive). */
  name: string;
  /** Relativní cesty k adresářům aplikací (vůči kořenu projektů). */
  dirs: string[];
  /** Volitelný popis / účel pracovního prostoru. */
  description?: string;
  /** ISO 8601 timestamp vytvoření. */
  createdAt: string;
  /** ISO 8601 timestamp poslední změny. */
  updatedAt: string;
}

export type WorkspacesFile = {
  version: 1;
  workspaces: Workspace[];
};

const DEFAULT_FILE = join(process.cwd(), '.launchpad-workspaces.json');

function getFilePath(): string {
  return process.env.LAUNCHPAD_WORKSPACES_FILE || DEFAULT_FILE;
}

/** Načte úložiště; vrátí prázdnou strukturu, pokud soubor neexistuje nebo je nevalidní. */
export function loadWorkspaces(): WorkspacesFile {
  const file = getFilePath();
  if (!existsSync(file)) {
    return { version: 1, workspaces: [] };
  }
  try {
    const raw = readFileSync(file, 'utf-8');
    const parsed = JSON.parse(raw) as WorkspacesFile;
    if (!parsed || parsed.version !== 1 || !Array.isArray(parsed.workspaces)) {
      return { version: 1, workspaces: [] };
    }
    // Sanitizace — odfiltruj nevalidní záznamy
    parsed.workspaces = parsed.workspaces.filter(
      (w): w is Workspace =>
        typeof w?.name === 'string' &&
        w.name.length > 0 &&
        Array.isArray(w.dirs) &&
        w.dirs.every((d) => typeof d === 'string')
    );
    return parsed;
  } catch {
    // Poškozený soubor — vrátíme prázdné úložiště (zápis ho přepíše)
    return { version: 1, workspaces: [] };
  }
}

/** Atomický zápis úložiště. */
export function saveWorkspaces(data: WorkspacesFile): void {
  const file = getFilePath();
  const dir = dirname(file);
  if (!existsSync(dir)) {
    mkdirSync(dir, { recursive: true });
  }
  const tmp = `${file}.tmp`;
  writeFileSync(tmp, JSON.stringify(data, null, 2), 'utf-8');
  renameSync(tmp, file);
}

export class WorkspaceValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'WorkspaceValidationError';
  }
}

/** Validuje vstup pro create/update. */
function validateInput(name: unknown, dirs: unknown): asserts name is string {
  if (typeof name !== 'string' || name.trim().length === 0) {
    throw new WorkspaceValidationError('Název pracovního prostoru je povinný.');
  }
  if (name.length > 64) {
    throw new WorkspaceValidationError('Název je příliš dlouhý (max 64 znaků).');
  }
  if (!Array.isArray(dirs) || dirs.length === 0) {
    throw new WorkspaceValidationError('Alespoň jeden adresář aplikace je povinný.');
  }
  if (!dirs.every((d) => typeof d === 'string' && d.trim().length > 0)) {
    throw new WorkspaceValidationError('Všechny adresáře musí být neprázdné řetězce.');
  }
  // Zakázat znaky, které by mohly rozbít URL nebo storage
  if (!/^[A-Za-z0-9 _\-\.\u00C0-\u017F]+$/.test(name)) {
    throw new WorkspaceValidationError('Název obsahuje nepovolené znaky.');
  }
}

/** Vytvoří nový pracovní prostor. Vyhodí chybu, pokud název již existuje. */
export function createWorkspace(
  name: string,
  dirs: string[],
  description?: string
): Workspace {
  validateInput(name, dirs);
  const data = loadWorkspaces();
  if (data.workspaces.some((w) => w.name === name)) {
    throw new WorkspaceValidationError(`Pracovní prostor "${name}" již existuje.`);
  }
  const now = new Date().toISOString();
  const ws: Workspace = {
    name,
    dirs: [...new Set(dirs)],
    description: description?.trim() || undefined,
    createdAt: now,
    updatedAt: now,
  };
  data.workspaces.push(ws);
  saveWorkspaces(data);
  return ws;
}

/** Aktualizuje existující pracovní prostor. */
export function updateWorkspace(
  name: string,
  dirs: string[],
  description?: string
): Workspace {
  validateInput(name, dirs);
  const data = loadWorkspaces();
  const idx = data.workspaces.findIndex((w) => w.name === name);
  if (idx === -1) {
    throw new WorkspaceValidationError(`Pracovní prostor "${name}" neexistuje.`);
  }
  const updated: Workspace = {
    ...data.workspaces[idx],
    dirs: [...new Set(dirs)],
    description: description?.trim() || data.workspaces[idx].description,
    updatedAt: new Date().toISOString(),
  };
  data.workspaces[idx] = updated;
  saveWorkspaces(data);
  return updated;
}

/** Smaže pracovní prostor. Vrací true, pokud byl smazán. */
export function deleteWorkspace(name: string): boolean {
  const data = loadWorkspaces();
  const before = data.workspaces.length;
  data.workspaces = data.workspaces.filter((w) => w.name !== name);
  if (data.workspaces.length === before) return false;
  saveWorkspaces(data);
  return true;
}

/** Vrátí pracovní prostor podle názvu, nebo null. */
export function getWorkspace(name: string): Workspace | null {
  return loadWorkspaces().workspaces.find((w) => w.name === name) ?? null;
}
