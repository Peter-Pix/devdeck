# Devdeck — Roadmap

> Stav: funkční, publikovatelné. Auto-discovery, status, start/stop, omnibar (Ctrl+K), workspaces, live logy, konfigurovatelná cesta, EN/CZ UI. Next.js 16 + React 19 + TS, port 3005.

## Co to je

Centrální rozcestník pro všechny aplikace ve zvoleném adresáři (default `~/projects`). Automaticky detekuje nové aplikace (`package.json` s `dev` scriptem), ukazuje stav, spouští/zastavuje, streamuje live logy.

## Strategie

Devdeck **není produkt na prodej**. Je to open-source nástroj (MIT) s jedním cílem: dostat hvězdy a pozornost, a pak sloužit jako páka — proof-of-work v obsahu, vstupní bod do agenturní nabídky, ukázka řemesla. Monetizace se řeší na úrovni služeb a obsahu, ne prodejem téhle appky.

Z toho plyne prioritizace: **přístupnost a dojem > funkce**.

---

## Hotovo

### Fáze 0: Zpřístupnit (hotovo 23. 12. 2026)
- [x] Přejmenovat projekt `launchpad` → `devdeck` (kód, docs, env `DEVDECK_*`, `devdeck.port`, `devdeck.workspaces`, `.devdeck-workspaces.json`, `devdeck.lang`, `devdeck.root`)
- [x] Publikovatelný balíček `@piskacek/devdeck` (bez `private`, `files`, `engines`, `bin`, `repository`, `keywords`)
- [x] CLI `bin/devdeck.mjs` — `npx @piskacek/devdeck`, `--port`, `--root`, `--no-open`, lazy build při prvním spuštění, auto-výběr volného portu
- [x] Next 16.3.1 → 16.5.3 (kritické advisories), `npm audit` čistý
- [x] README přepsaný: hero screenshot, `npx` install, tabulka funkcí, sekce Security/Roadmap
- [x] Screenshot `docs/screenshot.png` (1440×900, demo dataset — žádné reálné projekty)
- [x] OG image + favicon přegenerované na nové jméno, EN tagline
- [x] CI (`.github/workflows/ci.yml`) — Node 20/22/24, typecheck + testy + build
- [x] UX fix: UI ukazuje skutečný root serveru (`/api/settings`), ne zavádějící `~/projects`

### Základy (srpen 2026)
- [x] Server-side perzistentní workspaces (CRUD API + stop, atomic write)
- [x] Workspace UI modal + i18n + user guide
- [x] Sdílené API typy, pryč s `any` v routes
- [x] Unit testy: discover, process, guard, workspaces (41/41)
- [x] OG metadata, dynamický `<html lang>`, vlastní favicon

## Další

### Fáze 1: MCP server
- [ ] `devdeck mcp` — stdio MCP server nad existujícím API
- [ ] Tooly: `list_apps`, `start_app`, `stop_app`, `restart_app`, `get_logs`, `health`
- [ ] `docs/en/mcp.md` + příklad zapojení do Claude Code / Cursor
- [ ] README sekce "Give your agent hands on your dev servers"

### Fáze 2: Distribuce
- [ ] Přejmenovat GitHub repo `launchpad` → `devdeck` (redirecty zůstanou)
- [ ] `npm publish` pod `@piskacek` scope (potřebuje `npm login`)
- [ ] Social preview obrázek na GitHubu (nastavení repa, ne soubor)
- [ ] Show HN + r/webdev + r/selfhosted + awesome-listy
- [ ] Krátké demo GIF (20 s) do README

### Fáze 3: Volitelné, jen když to někoho zajímá
- [ ] Remote hosty přes SSH
- [ ] Menu-bar build (Tauri)
- [ ] Windows podpora (nahradit `ps`/`lsof` za `netstat`/WMI)
- [ ] Sdílené configy týmů

## Blokery
- Žádné. Repo je čisté, testy zelené.
