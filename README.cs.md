# 🚀 Devdeck

**Všechny tvoje lokální dev aplikace na jednom místě.**

Ukaž Devdecku složku. Sám najde každý projekt s `dev` scriptem, ukáže co běží a na jakém portu, spustí a zastaví je jedním klikem, streamuje logy a umí pustit celou skupinu najednou. Žádný registr, žádný config, žádná databáze.

![Devdeck dashboard](docs/screenshot.png)

```bash
npx @piskacek/devdeck
```

Pak otevři <http://localhost:3005>. To je vše — defaultně skenuje `~/projects`.

[![CI](https://github.com/Peter-Pix/devdeck/actions/workflows/ci.yml/badge.svg)](https://github.com/Peter-Pix/devdeck/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

> English version: [README.md](README.md)

---

## Proč

Když máš rozjetých deset projektů, znáš ten rituál: `cd` do správné složky, vzpomeň si na port, hádej jestli server ještě běží, `lsof`ni to, zabij zombie proces, otevři šest terminálů. Devdeck tohle nahradí jednou stránkou, která tvoje projekty už zná.

Záměrně nudné a lokální: Next.js aplikace na localhostu. Čte filesystem a process list. Nikam nic neposílá.

## Instalace

**npx (bez klonování)**

```bash
npx @piskacek/devdeck              # port 3005, skenuje ~/projects
npx @piskacek/devdeck -p 4000      # jiný port
npx @piskacek/devdeck --root ~/code
```

První spuštění jednou zbuildí appku (~30–60 s), pak už startuje hned.

**Ze zdroje**

```bash
git clone https://github.com/Peter-Pix/devdeck.git
cd devdeck
npm install
npm run dev
```

## Funkce

| | |
|---|---|
| **Auto-discovery** | Skenuje složku a hledá `package.json` s `dev` scriptem. Nové projekty se objeví samy — nic se neregistruje. |
| **Stav na první pohled** | Běží / zastaveno / konflikt portu, pro každou appku. Stav se čte z process listu, ne z toho, co si appka pamatuje. |
| **Ovládání jedním klikem** | Start (`npm run dev`) a stop — včetně celého procesního stromu, žádné osiřelé dev servery. |
| **Živé logy** | SSE stream stdout/stderr, obarvené podle úrovně, s pauzou, smazáním a stažením. |
| **Workspaces** | Seskup appky a spouštěj/stopuj skupinu jedním klikem. Uložené server-side v `.devdeck-workspaces.json` (atomic zápis), editovatelné v UI. |
| **Omnibar** | `Ctrl+K` filtruje podle názvu, složky, tagu, frameworku nebo stavu. `Enter` spustí vybranou appku. |
| **Vlastní cesta k projektům** | V ⚙️ (v `localStorage`), nebo při startu přes `--root` / `DEVDECK_ROOT`. |
| **UI česky i anglicky** | Přepínač v hlavičce, pamatuje si volbu v prohlížeči. |

## Jak to funguje

- **Discovery** (`lib/discover.ts`) — jedno `ps aux` a jedno `lsof` pro celý scan, ne pro každý projekt zvlášť. Framework se odvodí ze závislostí. Port z `devdeck.port`, z `dev` scriptu, nebo z defaultu frameworku.
- **Správa procesů** (`lib/process.ts`) — spouští `npm run dev` per appka, zabíjí celou procesní grupu, čistí stale porty a před zásahem ověří PID → pracovní adresář, takže recyklovaný PID nikdy nezabije omylem.
- **Živé logy** — server drží ring buffer pro každou appku a posílá ho přes SSE; prohlížeč ho vykresluje inkrementálně.
- **Guard** (`lib/guard.ts`) — každá mutující routa odmítne cokoli, co není loopback request.

Žádná externí DB, žádný daemon na pozadí, žádná telemetrie. Jeden Node proces.

## Požadavky

- Node **20.9+** na běh; **22.18+** pokud chceš spouštět testy (importují `lib/*.ts` přímo a spoléhají na nativní stripování typů).
- **macOS nebo Linux** — Devdeck používá `ps` a `lsof`, Windows zatím nepodporuje.
- Složka s JS/TS projekty, které mají `package.json`.

## Konfigurace

| Kde | Klíč | Význam |
|---|---|---|
| env | `DEVDECK_ROOT` | Default složka ke skenování (default `~/projects`) |
| env | `DEVDECK_WORKSPACES_FILE` | Kde žijí uložené workspaces |
| `package.json` | `devdeck.port` | Port pro tuhle appku |
| `package.json` | `devdeck.workspaces` | Workspaces deklarované projektem |
| `package.json` | `tags` | Volné tagy pro filtrování |
| CLI | `--port`, `--root`, `--no-open` | `devdeck --help` |

Workspaces uložené přes UI mají přednost před těmi z `package.json`.

## Bezpečnost

- Localhost-only guard na všech mutujících endpointech.
- Cesty projektů se validují před start/stop — žádné spouštění z libovolného adresáře.
- Nic neopouští tvůj stroj: žádná analytika, žádná volání do cloudu, žádné účty.

## Vývoj

```bash
npm install
npm run dev     # next dev na :3005
npm test        # node --test, bez frameworku
npm run build
```

41 testů nad discovery, správou procesů, localhost guardem a workspace storem. Dokumentace v [`docs/cs/`](docs/cs/) a [`docs/en/`](docs/en/). CI běží typecheck, testy a build na Node 22 a 24.

## Roadmapa

- **MCP server** — ať coding agenti (Claude Code, Cursor, …) umí vypsat, spustit, zastavit a číst logy tvých dev serverů.
- Remote hosty přes SSH.
- Menu-bar build, ať to může sedět v tray místo v kartě prohlížeče.

## Licence

MIT © 2026 Peter Piskáček
