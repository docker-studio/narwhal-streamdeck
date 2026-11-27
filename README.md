# Narwhal for Stream Deck

A Stream Deck plugin for [Narwhal](https://github.com/docker/narwhal): open it, start sessions, and see your Docker
Sandboxes at a glance.

| Key | What it does |
|---|---|
| Open Narwhal | Opens Narwhal, or brings it to the front. |
| New Session | Opens the start page, filled in with the key's prompt and sandbox. You press Start. |
| Search | Opens search, with the key's text if it has any. |
| Canned Prompt | Starts a session in a running sandbox with the key's prompt, and an optional folder. Shows a check mark once it started. Turn on "Ask before starting" to have Narwhal confirm first. |
| Sandbox | Shows the sandbox's agent mark, as Narwhal's sidebar does, with a dot for whether it is running, and opens it when pressed. |
| Artifacts | Opens Artifacts. |
| Quick Panel | Opens the quick panel. |

## Requirements

- Stream Deck 7.1 or later, on macOS 14 or later.
- A Narwhal that can be scripted (`feat/scripting` in `docker/narwhal`). An older Narwhal makes every key show the alert
  triangle; the plugin log says "This version of Narwhal can't be driven from Stream Deck."

The first key press makes macOS ask whether Elgato Stream Deck may control Narwhal. Allow it; you can change it later in
System Settings > Privacy & Security > Automation.

## How it talks to Narwhal

Each key runs `osascript` with one fixed script that sends Narwhal's `run command` with the key's words, the same words
the `narwhal` shell command takes (`start --sandbox api --prompt "…" -y`). The words are passed as arguments, never
written into the script. Sandbox keys poll every 5 seconds while they are on screen, and only ask Narwhal for its
sandboxes when it is already running, so they never launch it.

A key that fails shows the alert triangle. The reason is in the plugin's log,
`~/Library/Application Support/com.elgato.StreamDeck/Plugins/com.docker.narwhal.streamdeck.sdPlugin/logs/`.

## Development

```sh
npm install
npm test            # unit tests
npm run typecheck
npm run build       # bundles src/ into the plugin's bin/
npx streamdeck link com.docker.narwhal.streamdeck.sdPlugin   # once: install the plugin folder into Stream Deck
npm run watch       # rebuild and restart the plugin on change
npm run validate    # Elgato's manifest and layout checks
npm run pack        # dist/com.docker.narwhal.streamdeck.streamDeckPlugin
```

Key and list icons are generated: change a glyph in `scripts/icons.mjs` and run `node scripts/icons.mjs`. The glyphs
follow [Lucide](https://lucide.dev) (ISC). The plugin icon and the Open Narwhal key are Narwhal's app icon. Agent marks
are copied from Narwhal into `assets/agents` (licences in `assets/agents/LICENSES.md`); after changing one, run
`node scripts/agent-marks.mjs` to regenerate `src/keys/agent-marks.ts`. `ui/sdpi-components.js` is
[sdpi-components](https://sdpi-components.dev) v4.0.1, kept here so settings panels load nothing from the web.

`npm audit` reports `zod` 3 under `@elgato/streamdeck`. The fix is `zod` 4, which the SDK doesn't support yet; the
plugin only validates messages from the local Stream Deck app.

The design is in `docs/superpowers/specs/2026-11-27-stream-deck-plugin-design.md`.
