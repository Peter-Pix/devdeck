# Launchpad — Roadmapa

> Stav: Funkční rozcestník. Auto-discovery, status, spuštění, omnibar (Ctrl+K), workspaces, live logy, konfigurovatelná cesta k projektům. Next.js 16 + React 19 + TS, port 3005.

## Co to je
Centrální rozcestník pro všechny aplikace v zvoleném adresáři (default `~/projects`). Automaticky detekuje nové aplikace (package.json s dev scriptem), ukazuje stav, spouští/zastavuje, streamuje live logy.

## Cíl
Zpevnit základy, odstranit technický dluh a zlepšit vnímání projektu (marketing). Workspaces feature je hotová a otestovaná (17/17), ale **zatím necommitnutá** — nejvyšší priorita je ji pojistit do gitu.

---

## Fáze A: Základ — pojistit hotovou práci (CRITICAL)

> Nejdřív commitnout rozrobenou workspaces feature, ať nepřijdeme o hodiny práce. Tohle odemyká vše ostatní.

- [x] Commitnout workspaces feature: `git add lib/workspaces.ts app/api/apps/workspace/app/api/apps/workspace/manage/ tests/` + `git commit -m "feat: server-side perzistentní workspaces (CRUD API + stop)"` — ověřit, že zbývající diff je jen UI/dokumentace (5 min)
- [x] Commitnout UI + i18n + dokumentaci: `git add app/ docs/ lib/i18n.ts lib/discover.ts .gitignore package.json` + `git commit -m "feat: workspace UI modal + i18n + user-guide"` — ověřit working tree je čistý (5 min)
- [x] Ověřit čistý stav: `git status` prázdný + `npm test` (17/17 PASS) + `npx tsc --noEmit` exit 0 (5 min)

## Fáze B: Funkce — odstranit technický dluh

- [x] Vytvořit `app/api/apps/types.ts` se sdílenými typy pro API routes (WorkspaceRequest, WorkspaceResponse, StartResult, DeleteResult) + `errorMessage(err: unknown)` helper (5 min)
- [x] Nahradit `any` v `app/api/apps/workspace/manage/route.ts`: `body: any` → typovaný `WorkspaceRequest`, `catch (e: any)` → `unknown` + `errorMessage()` (5 min)
- [x] Nahradit `any` v `app/api/apps/workspace/route.ts`: `body: any`, `Record<string, any>`, `catch (e: any)` → typované verze (5 min)
^- [x] Přidat unit testy pro `lib/discover.ts` — `tests/discover.test.mjs`: mock adresář s package.json (next/vite/node), ověřit `discoverApps()` vrací správný framework + devScript (5 min)
- [x] Přidat unit testy pro `lib/process.ts` — `tests/process.test.mjs`: `isPortBusy`, `killAppProcesses`, `validateAppDir` (valid/invalid dir) (5 min)
- [x] Přidat unit testy pro `lib/guard.ts` — `tests/guard.test.mjs`: `assertLocalhost` s mock Request (localhost ok, non-localhost → 403) (5 min)
- [x] Ověřit vše: `npm test` (všechny testy PASS) + `npx tsc --noEmit` exit 0 + `npm run build` PASS (5 min)

## Fáze C: Marketing — zlepšit vnímání projektu

- [x] Přidat OG metadata do `app/layout.tsx`: `og:title`, `og:description`, `og:image` (odkaz na `/og-image.png`), `og:url`, `twitter:card` (5 min)
- [x] Vytvořit OG image `public/og-image.png` (1200×630, dark + gold akcent, název Launchpad + tagline) — přes skript nebo nástroj (5 min)
- [x] Dynamický `<html lang>` v `app/layout.tsx` — podle i18n jazyka (en/cs) místo pevného `lang="en"` (5 min)
- [x] Odstranit default Next.js SVG z `public/` — odstraněny `file.svg`, `globe.svg`, `next.svg`, `vercel.svg`, `window.svg` (dead weight); vlastní favicon už je `app/favicon.ico` (5 min)
- [x] Vytvořit vlastní favicon `app/icon.png` (Launchpad ikona, 32×32) + odstranit default `app/favicon.ico` (5 min)
- [x] Ověřit build + `/og-image.png` HTTP 200 + og:image v HTML + favicon funguje (5 min)

## Fáze D: Dokumentace — maintainability

- [x] Synchronizovat `docs/en/architecture.md` s novým `lib/workspaces.ts` + `app/api/apps/workspace/manage/` + `tests/` (5 min)
- [x] Synchronizovat `docs/cs/architecture.md` — stejné doplnění workspaces + manage route (5 min)
- [x] Ověřit README.md odpovídá realitě (workspaces CRUD, API, tests — už částečně vylepšeno Archivistem) + opravit odchylky — ověřeno: 41/41 testů, 17 workspaces testů, struktura kódu odpovídá (5 min)
- [ ] Commitnout Fázi B–D logicky (refactor / test / feat(og) / docs) — final `git status` čistý (5 min)

---

## Blokery
- **Workspaces feature necommitnutá** — Fáze A (commit) má nejvyšší prioritu, dokud není hotová, hrozí ztráta práce.
