# Grok Build Usage (Stream Deck plugin)

**English** | [日本語](README.ja.md)

Shows your Grok Build (formerly Cursor) plan usage on two Stream Deck keys.

| Models | Models (high usage) | On-Demand (off) | On-Demand (on) |
|:---:|:---:|:---:|:---:|
| <img src="docs/images/models.svg" width="120" alt="Models key"> | <img src="docs/images/models-high.svg" width="120" alt="Models key, high usage"> | <img src="docs/images/on-demand-off.svg" width="120" alt="On-Demand key, disabled"> | <img src="docs/images/on-demand-on.svg" width="120" alt="On-Demand key, enabled"> |

*Sample values.*

| Key | Shows |
|---|---|
| **Models** | Concentric donut. **Outer ring** = Cursor models, **inner ring** = other models. Numbers in the middle are the percentages used (top = outer, bottom = inner). |
| **On-Demand & Reset** | On-demand spend (or `OFF`) and the number of days until the billing cycle resets. |

Ring and number colours: green below 70 %, orange 70–89 %, red 90 % and above.
Press a key to refresh immediately; otherwise it refreshes every 5 minutes.

## Requirements

- Stream Deck app 7.1 or later (Windows 10+, macOS 12+)
- A Grok Build / Cursor account you can sign in to at <https://cursor.com/dashboard>

> **Platform note:** developed and tested on Windows only. The macOS declaration is untested — reports welcome.

## Install

1. Download `io.github.mga-ueda.grok-build-usage.streamDeckPlugin` from the Releases page (or build it yourself, see below) and double-click it.
2. Drag **Models** and **On-Demand & Reset** from the *Grok Build Usage* category onto two keys.
3. In the settings panel of either key, paste your session cookie (below). The setting is shared by both keys.

## Getting the cookie

1. Sign in at <https://cursor.com/dashboard> in Chrome.
2. Press `F12` → **Application** → **Cookies** → `https://cursor.com`.
3. Copy the **Value** of `WorkosCursorSessionToken` and paste it into the plugin's *Cookie* field.

When the cookie expires the key shows *Re-login*; repeat the steps above.

## ⚠️ Read this before using

- **The cookie is your login session.** Anyone who gets it can act as you on cursor.com. Never share it, never post it in an issue. The plugin stores it in Stream Deck's plugin settings on your machine (not encrypted) and sends it only to `https://cursor.com`.
- **This uses an undocumented endpoint** (`GET https://cursor.com/api/usage-summary`), the same one the web dashboard uses. It is not an official API: it can change or disappear without notice, and using it may not be covered by the service's terms. Use at your own risk.
- Not affiliated with or endorsed by xAI, Cursor, Anysphere or Elgato.

## Build from source

Requires Node.js 20+ (developed on 26).

```powershell
npm install
npm run build        # bundles src/ -> io.github.mga-ueda.grok-build-usage.sdPlugin/bin/plugin.js
npm run typecheck
npm run pack         # creates the .streamDeckPlugin file
```

For development, link the plugin folder into Stream Deck and reload after each build:

```powershell
npm run link
npm run restart
```

(If `streamdeck link` fails with `EEXIST` on Windows, create a junction instead:
`New-Item -ItemType Junction -Path "$env:APPDATA\Elgato\StreamDeck\Plugins\io.github.mga-ueda.grok-build-usage.sdPlugin" -Target (Resolve-Path .\io.github.mga-ueda.grok-build-usage.sdPlugin)`.)

`npm run icons` regenerates the PNG icons from `scripts/make-icons.js`.

## Third-party

`ui/sdpi-components.js` is [sdpi-components](https://sdpi-components.dev) v4 (Corsair Memory Inc. and contributors), bundled unmodified for offline use; see the licence header at the top of that file.

## License

[MIT](LICENSE)
