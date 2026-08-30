# Stav projektu: Launchpad

> Audit: 2026-08-30 · The Archivist (Sovereign OS) · 100% faktický, z README, ROADMAP, kódu, git logu

## Co to je
Centrální rozcestník pro lokální dev aplikace. Auto-discovery projektů s `package.json` dev skriptem v zvoleném adresáři (default `~/projects`). Next.js 16 + React 19 + TypeScript. Běží na localhostu (port 3005).

## Co je hotové ✅

### Auto-discovery & detekce
- `lib/discover.ts` — skenuje adresář, najde projekty s `dev` skriptem. Optimalizováno: 1× `ps aux` + 1× `lsof` místo 80× (commit `b437f5c`, 30× rychlejší).
- `AppInfo` rozhraní — id, name, dir, framework (next/vite/node/other), devScript, port, running, healthy, url, portConflict, tags, workspaces, healthPath, lastCommit, createdAt.

### Správa & ovládání aplikací
- Start/stop aplikací (`npm run dev`), detekce běhu, port conflict warning.
- `lib/process.ts` — robustní správa dev procesů: `isPortBusy`, `getPortPid`, `isPidAlive`, `pidCwdMatches`, `isAppRunning`, `startDevProcess`, `killAppProcesses` (zabije process group, žádné orphan), `validateAppDir`.
- Detekce stale portu od zabitého procesu + čištění (commit `b6a830b`, `b96b05f` — Fáze 1 robustnost hotová).

### Live logy
- SSE streaming (stdout/stderr real-time), barevné úrovně (info/warn/error/debug), pause/download/clear, source maps.
- Routes: `/api/apps/logs/stream`, `logs/clear`, `logs/download`.

### Workspaces (nová server-side perzistence — necommitnutá, working tree)
- `lib/workspaces.ts` — perzistentní úložiště `.launchpad-workspaces.json` (atomický zápis temp+rename, sanitizace na load, poškozený soubor → prázdné úložiště). CRUD: create/update/delete/get/load.
- API: `POST /api/apps/workspace/manage` (create/update/delete), `GET /api/apps/workspace` (list), `DELETE /api/apps/workspace` (stop — killAppProcesses).
- Podpora `{ dirs }` i `{ name }` (uložený workspace). Sloučení s `package.json.launchpad.workspaces` (server-side wins).
- UI: "Spravovat pracovní prostory" modal + stop tlačítko.
- Testy: `tests/workspaces.test.mjs` — **17/17 PASS** (`npm test` 17 pass).

### UX & filtry
- Omnibar (Ctrl+K), filtry (framework/stav/tag/text), řazení (A-Z/last commit/created), počítadlo výsledků.
- Relativní čas (last commit, created). Stavový filtr Běží/Offline. Live hledání.
- Konfigurovatelná cesta k projektům (⚙️ → localStorage → query param `root`; fallback `LAUNCHPAD_ROOT` → `~/projects`).
- Auto-otevření po startu (localStorage toggle).
- **Kompletní i18n EN/CS** (commit `e332448`) — přepínač jazyka v UI.

### Zabezpečení
- `lib/guard.ts` — `assertLocalhost` (všechny mutační /api/apps/* routes vyžadují localhost).
- `validateAppDir()` — odmítne ne-projektové adresáře před startem/killem.

## Co chybí / je rozbité ⚠️
- **Working tree NENÍ čistý** — 8 modifikovaných souborů + 3 untracked (workspaces feature je necommitnutá):
  - M: .gitignore, ROADMAP.md, api/apps/workspace/route.ts, globals.css, page.tsx, docs/cs/user-guide.md, docs/en/user-guide.md, lib/discover.ts, lib/i18n.ts, package.json
  - Untracked: `app/api/apps/workspace/manage/`, `lib/workspaces.ts`, `tests/`
  - ROADMAP.md tvrdí "Fáze 3 workspaces hotové (30. 8.)" — kód existuje, ale NENÍ zcommittnutý.

## Technický dluh 🧹
- `app/api/apps/workspace/manage/route.ts` a `workspace/route.ts` používají `any` typy (`body: any`, `Record<string, any>`, `catch (e: any)`) — žádný sdílený types soubor.
- Testy jen pro workspaces — chybí unit testy pro discover.ts, process.ts, guard.ts, i18n.ts.
- README byl zastaralý vůči workspaces feature (teď vylepšen — tento audit).
- `.launchpad-workspaces.json` je v `.gitignore` (správně — user data).

## Pozorování / rizika 🔍
- Workspaces CRUD API necommitnuté = riziko ztráty práce. Doporučeno co nejdřív commitnout.
- ROADMAP uvádí workspaces jako hotové, ale git history je neobsahuje — dokumentace běží napřed před commity.
- `killAppProcesses` spoléhá na `ps`/`lsof` (Unix-only) — na Windows by to nefungovalo, ale projekt je zaměřen na localhost dev na macOS/Linux.
- Port 3005 pevně v `dev` scriptu — konflikt, pokud je obsazený.
- Detached procesy s vlastní process group (pokud je dev tool spawnuje) by kill mohl přežít — limitace jako v cz-executor killTree.
