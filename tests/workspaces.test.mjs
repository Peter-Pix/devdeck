// Testy pro lib/workspaces.ts — server-side perzistentní úložiště pracovních prostorů.
// Spustí se: node --test tests/workspaces.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, existsSync, readFileSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';

// Nastavit dočasnou cestu pro úložiště před importem modulu.
const tmp = mkdtempSync(join(tmpdir(), 'launchpad-ws-'));
process.env.LAUNCHPAD_WORKSPACES_FILE = join(tmp, 'workspaces.json');

const mod = await import('../lib/workspaces.ts?v=' + Date.now()).catch(async () => {
  // ts-node fallback — pokud .ts nejde naimportovat, použijeme node:test s nativní TS podporou (Node 22+)
  return await import('../lib/workspaces.ts');
});

const {
  loadWorkspaces,
  createWorkspace,
  updateWorkspace,
  deleteWorkspace,
  getWorkspace,
  WorkspaceValidationError,
} = mod;

test('loadWorkspaces: vrátí prázdnou strukturu, pokud soubor neexistuje', () => {
  const data = loadWorkspaces();
  assert.equal(data.version, 1);
  assert.deepEqual(data.workspaces, []);
});

test('createWorkspace: vytvoří nový pracovní prostor', () => {
  const ws = createWorkspace('test-1', ['app-a', 'app-b'], 'Test workspace');
  assert.equal(ws.name, 'test-1');
  assert.deepEqual(ws.dirs, ['app-a', 'app-b']);
  assert.equal(ws.description, 'Test workspace');
  assert.ok(ws.createdAt);
  assert.ok(ws.updatedAt);
  assert.equal(ws.createdAt, ws.updatedAt);
});

test('createWorkspace: deduplikuje dirs', () => {
  const ws = createWorkspace('test-dedupe', ['app-x', 'app-x', 'app-y']);
  assert.deepEqual(ws.dirs, ['app-x', 'app-y']);
});

test('createWorkspace: vyhodí chybu na duplicitní název', () => {
  assert.throws(
    () => createWorkspace('test-1', ['other']),
    (e) => e instanceof WorkspaceValidationError && /již existuje/.test(e.message)
  );
});

test('createWorkspace: vyhodí chybu na prázdný název', () => {
  assert.throws(
    () => createWorkspace('', ['app']),
    WorkspaceValidationError
  );
  assert.throws(
    () => createWorkspace('   ', ['app']),
    WorkspaceValidationError
  );
});

test('createWorkspace: vyhodí chybu na prázdné dirs', () => {
  assert.throws(
    () => createWorkspace('test-empty', []),
    WorkspaceValidationError
  );
});

test('createWorkspace: vyhodí chybu na nepovolené znaky v názvu', () => {
  assert.throws(
    () => createWorkspace('test/bad', ['app']),
    WorkspaceValidationError
  );
  assert.throws(
    () => createWorkspace('test@bad', ['app']),
    WorkspaceValidationError
  );
});

test('updateWorkspace: aktualizuje dirs a description', () => {
  const ws = updateWorkspace('test-1', ['app-c', 'app-d'], 'Updated');
  assert.deepEqual(ws.dirs, ['app-c', 'app-d']);
  assert.equal(ws.description, 'Updated');
  assert.ok(ws.updatedAt >= ws.createdAt);
});

test('updateWorkspace: zachová description, pokud není předána', () => {
  // Nejprve nastavit description
  updateWorkspace('test-1', ['app-c'], 'Keep me');
  // Pak aktualizovat bez description
  const ws = updateWorkspace('test-1', ['app-c', 'app-e']);
  assert.equal(ws.description, 'Keep me');
});

test('updateWorkspace: vyhodí chybu, pokud workspace neexistuje', () => {
  assert.throws(
    () => updateWorkspace('does-not-exist', ['app']),
    (e) => e instanceof WorkspaceValidationError && /neexistuje/.test(e.message)
  );
});

test('deleteWorkspace: smaže pracovní prostor', () => {
  // Vytvoř
  createWorkspace('to-delete', ['app-x']);
  assert.ok(getWorkspace('to-delete'));
  // Smaž
  const removed = deleteWorkspace('to-delete');
  assert.equal(removed, true);
  assert.equal(getWorkspace('to-delete'), null);
});

test('deleteWorkspace: vrátí false, pokud workspace neexistuje', () => {
  const removed = deleteWorkspace('never-existed');
  assert.equal(removed, false);
});

test('getWorkspace: vrátí workspace nebo null', () => {
  createWorkspace('lookup-test', ['app-1']);
  const ws = getWorkspace('lookup-test');
  assert.ok(ws);
  assert.equal(ws.name, 'lookup-test');
  assert.equal(getWorkspace('nope'), null);
});

test('loadWorkspaces: přečte uložená data z disku', () => {
  createWorkspace('persisted', ['app-1', 'app-2']);
  // Načti znovu (simulace nového processu)
  const data = loadWorkspaces();
  const ws = data.workspaces.find((w) => w.name === 'persisted');
  assert.ok(ws);
  assert.deepEqual(ws.dirs, ['app-1', 'app-2']);
});

test('loadWorkspaces: soubor existuje a obsahuje validní JSON', () => {
  createWorkspace('final', ['app-z']);
  const file = process.env.LAUNCHPAD_WORKSPACES_FILE;
  assert.ok(existsSync(file));
  const raw = readFileSync(file, 'utf-8');
  const parsed = JSON.parse(raw);
  assert.equal(parsed.version, 1);
  assert.ok(Array.isArray(parsed.workspaces));
  assert.ok(parsed.workspaces.some((w) => w.name === 'final'));
});

test('poškozený JSON soubor nezpůsobí pád — vrátí prázdné úložiště', () => {
  const file = process.env.LAUNCHPAD_WORKSPACES_FILE;
  writeFileSync(file, '{not valid json');
  const data = loadWorkspaces();
  assert.deepEqual(data.workspaces, []);
});

// Cleanup
test('cleanup', () => {
  rmSync(tmp, { recursive: true, force: true });
});
