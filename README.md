# 🚀 Devdeck

**Every local dev app you own, on one deck.**

Point Devdeck at a folder. It finds every project with a `dev` script, shows what's running and on which port, starts and stops them with one click, streams the logs, and launches whole groups together. No registry to maintain, no config file to write, no database.

![Devdeck dashboard](docs/screenshot.png)

```bash
npx @peterpix/devdeck
```

Then open <http://localhost:3005>. That's it — it scans `~/projects` unless you tell it otherwise.

[![CI](https://github.com/Peter-Pix/devdeck/actions/workflows/ci.yml/badge.svg)](https://github.com/Peter-Pix/devdeck/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Node](https://img.shields.io/badge/node-%3E%3D20.9-brightgreen.svg)](package.json)

---

## Why

If you juggle a dozen side projects, you already know the ritual: `cd` into the right folder, remember the port, guess whether the server is still up, `lsof` something, kill a zombie process, open six terminals. Devdeck replaces all of that with one page that already knows your projects.

It is deliberately boring and local: a Next.js app you run on localhost. It reads your filesystem and your process list. It sends nothing anywhere.

## Install

**npx (no clone needed)**

```bash
npx @peterpix/devdeck              # port 3005, scans ~/projects
npx @peterpix/devdeck -p 4000      # different port
npx @peterpix/devdeck --root ~/code
```

The published package ships a prebuilt app, so `npx` starts in a few seconds — there is no build step on first run. Building only happens when you run it from a source clone.

**From source**

```bash
git clone https://github.com/Peter-Pix/devdeck.git
cd devdeck
npm install
npm run dev
```

## Features

| | |
|---|---|
| **Auto-discovery** | Scans a folder for `package.json` with a `dev` script. New projects show up on their own — nothing to register. |
| **Status at a glance** | Running / stopped / port conflict, per app. Detects the real state from the process list, not from what it last remembered. |
| **One-click control** | Start (`npm run dev`) and stop — including the whole process tree, so no orphaned dev servers. |
| **Live logs** | Server-Sent Events stream of stdout/stderr, colour-coded by level, with pause, clear, and download. |
| **Workspaces** | Group apps and start/stop the group in one click. Stored server-side in `.devdeck-workspaces.json` (atomic writes), editable in the UI. |
| **Omnibar** | `Ctrl+K` filters by name, folder, tag, framework, or state. `Enter` starts the highlighted app. |
| **Custom projects path** | Set it in ⚙️ (kept in `localStorage`), or launch with `--root` / `DEVDECK_ROOT`. |
| **English / Czech UI** | Language toggle in the header, remembered per browser. |

## How it works

- **Discovery** (`lib/discover.ts`) — one `ps aux` and one `lsof` call for the whole scan, not one per project. Framework is inferred from dependencies. The port comes from `devdeck.port`, the `dev` script, or the framework default.
- **Process control** (`lib/process.ts`) — spawns `npm run dev` per app, kills the process group, cleans up stale ports, and verifies PID → working directory before touching anything, so a recycled PID never gets killed by mistake.
- **Live logs** — the server keeps a ring buffer per app and pushes it over SSE; the browser renders it incrementally.
- **Guard** (`lib/guard.ts`) — every mutating route rejects anything that isn't a loopback request.

No external database, no background daemon, no telemetry. One Node process.

## Requirements

- Node **20.9+** to run it; **22.18+** if you want to run the tests (they import `lib/*.ts` directly and rely on native TypeScript stripping).
- **macOS or Linux** — Devdeck uses `ps` and `lsof` for discovery and port checks, so Windows isn't supported yet.
- A folder of JS/TS projects with `package.json` files.

## Configuration

| Where | Key | Meaning |
|---|---|---|
| env | `DEVDECK_ROOT` | Default folder to scan (default `~/projects`) |
| env | `DEVDECK_WORKSPACES_FILE` | Where saved workspaces live |
| `package.json` | `devdeck.port` | Port for this app |
| `package.json` | `devdeck.workspaces` | Workspaces declared by the project itself |
| `package.json` | `tags` | Free-form tags for filtering |
| CLI | `--port`, `--root`, `--no-open` | `devdeck --help` for all options |

Workspaces saved through the UI win over ones declared in `package.json`.

## Security

- Localhost-only guard on all mutating endpoints.
- Project paths are validated before start/stop — no arbitrary directory execution.
- Nothing leaves your machine: no analytics, no cloud calls, no accounts.

## Development

```bash
npm install
npm run dev     # next dev on :3005
npm test        # node --test, no framework
npm run build
```

41 tests across discovery, process control, the localhost guard, and the workspace store. Docs live in [`docs/en/`](docs/en/) and [`docs/cs/`](docs/cs/). CI runs typecheck, tests and build on Node 22 and 24.

## Roadmap

- **MCP server** — let coding agents (Claude Code, Cursor, …) list, start, stop and read logs from your dev servers.
- Remote hosts over SSH.
- A menu-bar build so it can sit in the tray instead of a browser tab.

Ideas and issues are welcome. This project is intentionally small; the bar for a new feature is that it removes a daily annoyance.

## License

MIT © 2026 Peter Piskáček
