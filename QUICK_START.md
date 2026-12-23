# Devdeck — Quick Start

From zero to a working deck of your dev apps in under 2 minutes.

## 1️⃣ Run it

```bash
npx @peterpix/devdeck
```

Or from source:

```bash
git clone https://github.com/Peter-Pix/devdeck.git
cd devdeck && npm install && npm run dev
```

## 2️⃣ Open it

<http://localhost:3005> — the browser opens by itself on macOS.

## 3️⃣ Point it at your projects

Devdeck scans `~/projects` by default. To change it:

```bash
npx @peterpix/devdeck --root ~/code
```

or click ⚙️ in the header and paste a path (stored in `localStorage`).

Every folder with a `package.json` and a `dev` script becomes a card. Nothing to register.

## Common actions

| Action | How |
|---|---|
| Start / stop an app | ▶ / ✕ on the card |
| Read its logs | `⎇ Log` on the card |
| Open it in the browser | `Open ↗` (shown when it's up) |
| Search / jump | `Ctrl+K`, then `Enter` |
| Start a whole group | workspace buttons in the header |
| Refresh | `↻` |

## Tips

- `Esc` closes search, settings, and the log drawer.
- A port number in the card comes from `devdeck.port`, your `dev` script, or the framework default — in that order.
- Saved workspaces live in `.devdeck-workspaces.json`; set `DEVDECK_WORKSPACES_FILE` to move that file.
- If a card says "port conflict", something else is squatting on that port — Devdeck tells you instead of starting a broken server.

## Next

- [README.md](README.md) — full feature list
- [docs/en/](docs/en/) — user guide, architecture, API reference
- [docs/en/contributing.md](docs/en/contributing.md) — how to contribute
