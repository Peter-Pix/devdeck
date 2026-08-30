# 🚀 Launchpad

A central launcher for all your local dev apps. Point it at a folder, and it **auto-discovers** every project with a `package.json` dev script — no manual registry, no config files. See what's running, start/stop apps, stream live logs, and launch whole workspaces with one click.

Built for localhost. Runs entirely on your machine.

## 📖 Documentation

### Quick Start
See [QUICK_START.md](QUICK_START.md) for a 30-second setup guide.

### Full Documentation
Comprehensive documentation is available in both English and Czech:

- **English**: [`docs/en/`](docs/en/)
  - [User Guide](docs/en/user-guide.md) — How to use Launchpad
  - [Contributor Guide](docs/en/contributing.md) — How to develop/contribute
  - [API Reference](docs/en/api-reference.md) — Technical API details
  - [Architecture](docs/en/architecture.md) — System design overview
  - [Development Workflow](docs/en/development.md) — Setup and best practices
  - [Cheat Sheet](docs/en/cheat-sheet.md) — Quick reference

- **Czech**: [`docs/cs/`](docs/cs/)
  - [Uživatelská příručka](docs/cs/user-guide.md) — Jak používat Launchpad
  - [Průvodce přispěvatele](docs/cs/contributing.md) — Jak vyvíjet/přispívat
  - [Referenční příručka API](docs/cs/api-reference.md) — Technické detaily API
  - [Architektura](docs/cs/architecture.md) — Přehled návrhu systému
  - [Postup vývoje](docs/cs/development.md) — Nastavení a nejlepší praktiky
  - [Cheat Sheet](docs/cs/cheat-sheet.md) — Rychlá referencia

### README Languages
- [`README.md`](README.md) — This file (English)
- [`README.cs.md`](README.cs.md) — Czech version

## 🚀 Quick Start

```bash
# Clone the repo
git clone https://github.com/Peter-Pix/launchpad.git
cd launchpad

# Install dependencies
npm install

# Run it
npm run dev
```

Open [http://localhost:3005](http://localhost:3005) — Launchpad will auto-scan your `~/projects` folder (or change it via ⚙️ settings).

## 🔑 Features

### Auto-discovery
- Scans chosen directory (default `~/projects`)
- Finds every project with `package.json` containing a `dev` script
- Automatically detects new projects — no manual registration

### State & Control
- See app state: running, stopped, port conflict
- One-click start (`npm run dev`) or stop
- Shows port usage and warns on conflicts

### Live Logs
- Stream stdout/stderr in real time
- Color-coded log levels (info, warn, error, debug)
- Pause, download, clear logs
- Source maps (when available)

### Workspaces
- Define groups of apps to start/stop together
- Launch/stop entire workspaces with one click
- **Server-side persistent storage** — custom workspaces saved to `.launchpad-workspaces.json`
  (atomic write via temp file + rename; sanitized on load; corrupt file handled gracefully)
- **Full CRUD** — create, update, delete via UI modal ("Spravovat pracovní prostory")
- Two start forms: `{ dirs: [...] }` (ad-hoc) or `{ name }` (saved workspace)
- Merged with `package.json`-declared workspaces (`launchpad.workspaces`) — server-side wins
- `DELETE /api/apps/workspace` stops all running processes in a workspace
- Storage path overridable via `LAUNCHPAD_WORKSPACES_FILE` env var

### Configurable Projects Path
- Click ⚙️ gear icon in top-right
- Set custom path to projects folder (e.g., `/mnt/code`, `/workspaces`)
- Saved to `localStorage` — remembers between sessions
- Fallback: `LAUNCHPAD_ROOT` env → `~/projects`

### Search & Filters (Ctrl+K)
- Instant filtering by:
  - Framework (Next.js, Vite, Node, other)
  - State (running, stopped, offline)
  - Tags (add `tags` to `package.json`)
  - Text search (name, directory, tags)
- Sorting: A–Z, last commit, created date

### Keyboard Shortcuts
- `Ctrl+K` — Focus search
- `Esc` — Close search/settings/logs
- `Enter` in omnibar — Start selected app

### Settings (⚙️)
- **Projects path** — Where Launchpad looks for apps
- **Auto-open** — Automatically open app in browser after start
- **Language UI** — English/Czech toggle (next to gear icon)

## 🛠️ Development

See [CONTRIBUTING.en.md](docs/en/contributing.md) for detailed contributor guide.

### Architecture
- **Next.js 16** (App Router) — React 19, TypeScript
- **Backend API routes** — `/api/apps/*` for app management
- **Server-Sent Events** — Live log streaming
- **Local storage** — `localStorage` for settings and language
- **Zero external DB deps** — All runs in Node.js processes

### Code Structure
```
launchpad/
├── app/                     # Next.js app router (App Router)
│   ├── api/apps/            # App management API
│   │   ├── route.ts         #   GET list apps
│   │   ├── types.ts         #   Shared API types (WorkspaceRequest, StartResult, ...)
│   │   ├── start/           #   POST start single app
│   │   ├── kill/            #   POST stop single app
│   │   ├── health/          #   GET async health-check
│   │   ├── logs/            #   GET stream/clear/download logs (SSE)
│   │   └── workspace/       #   Workspace start/stop
│   │       ├── route.ts     #     GET list / POST start / DELETE stop
│   │       └── manage/      #     POST CRUD (create/update/delete)
│   ├── api/settings/        # GET/POST settings
│   ├── layout.tsx           # Root layout
│   └── page.tsx             # Main UI (dashboard, omnibar)
├── lib/                     # Shared utilities
│   ├── discover.ts          # Auto-discovery (ps + lsof, 30× faster)
│   ├── workspaces.ts        # Persistent workspace store (CRUD)
│   ├── process.ts           # Process/spawn/kill helpers
│   ├── guard.ts             # localhost request guard
│   ├── i18n.ts              # Internationalization (EN/CZ)
│   ├── log-level.ts         # Log level detection
│   └── root.ts              # Root path configuration
├── tests/                   # Node tests (node --test, 41 total)
│   ├── workspaces.test.mjs  #   Workspace store CRUD (17 tests)
│   ├── discover.test.mjs    #   Auto-discovery
│   ├── process.test.mjs     #   Process/port helpers
│   └── guard.test.mjs       #   localhost guard
├── app/globals.css          # Global CSS
├── public/                  # Static assets (og-image, favicon)
```

## ✅ Tests

Run with Node's built-in test runner (Node 22+):

```bash
npm test                  # all tests
npm run test:workspaces  # workspace store tests only
```

- **41/41 PASS** across 4 suites — `tests/workspaces.test.mjs` (17), `tests/discover.test.mjs`, `tests/process.test.mjs`, `tests/guard.test.mjs`
- Workspace store tests cover create/update/delete/get/load, validation, atomic write
- Uses `LAUNCHPAD_WORKSPACES_FILE` pointing to a temp dir — no touch of real data

## 🛡️ Security & Safety

- **Localhost-only guard** — all `/api/apps/*` mutating routes assert the request comes from `localhost` (`lib/guard.ts`)
- **Project-path validation** — `validateAppDir()` rejects non-project dirs before start/kill
- **Port conflict detection** — stale port from a killed process detected and cleaned (`lib/process.ts`)
- **Process-tree kill** — `killAppProcesses()` kills the whole dev process group, no orphans

## 📝 Conventional Commits

We use [Conventional Commits](https://www.conventionalcommits.org/):
- `feat:` — New feature
- `fix:` — Bug fix
- `docs:` — Documentation
- `refactor:` — Code refactor
- `test:` — Tests
- `chore:` — Maintenance

## 📄 License

MIT — see [LICENSE](LICENSE) file.

© 2026 Peter Piskáček
