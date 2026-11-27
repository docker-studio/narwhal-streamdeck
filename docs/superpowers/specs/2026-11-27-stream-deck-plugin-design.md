# Narwhal for Stream Deck

## What it is

A Stream Deck plugin that drives Narwhal through the scripting surface Narwhal gained on `feat/scripting`
(`docker/narwhal`, spec `docs/superpowers/specs/2026-11-27-scripting-design.md`). Phase 1 uses only what that surface
offers. Phase 2, a separate spec, adds read-only "needs you" and session status to Narwhal's scripting and keys for it.

## Decisions

| Question | Decision |
|---|---|
| Scope | Phase 1: eight keys on today's scripting surface (Open Project needs Narwhal's `projects` and `project`, from [#484](https://github.com/docker/narwhal/pull/484)). Phase 2: "needs you" and session status, after Narwhal exposes them. |
| Repository | `github.com/docker-studio/narwhal-streamdeck`, internal. |
| SDK | `@elgato/streamdeck` 3, TypeScript, bundled with Rollup; `SDKVersion` 3, Stream Deck 7.1 or later, Node 24, macOS only. |
| Plugin id | `com.docker.narwhal.streamdeck`. |
| Transport | `osascript` runs one fixed AppleScript that sends `run command` to `com.docker.narwhal`. The words go as arguments, never into the script's text. No `narwhal` command needs to be installed. |
| Launching Narwhal | Pressing a key may launch Narwhal. Status polling never does. |
| Canned prompt confirmation | A per-key "Ask before starting" checkbox, off by default. |
| Settings panels | `sdpi-components` v4, kept in the plugin folder, not loaded from the web. |
| Icons | Plugin icon and the Open Narwhal key: Narwhal's app icon. Other key images, and all list icons: the SF Symbol Narwhal shows for the command (New Session `plus.bubble`, Search `magnifyingglass`, Canned Prompt `text.cursor` as on "Run prompt", Sandbox `shippingbox`, Open Project `rectangle.stack` (`Project.symbol`), Artifacts `square.stack.3d.up`, Quick Panel `rectangle.center.inset.filled`, Open Narwhal's list icon `macwindow`), rendered by `scripts/icons.swift` as PNGs. On keys the symbol is white on the app icon's tile, a rounded square in its blue gradient with black around it, so every key looks like the Open Narwhal key. The plugin runs only on macOS, the platform the SF Symbols licence covers. The category icon is Lucide's bot, since Narwhal has no monochrome mark. |

## Keys

| Key | Settings | On press | Key shows |
|---|---|---|---|
| Open Narwhal | none | `open -b com.docker.narwhal` | its icon |
| New Session | prompt, sandbox (both optional) | `new [--prompt P] [--sandbox S]` | its icon |
| Search | query (optional) | `search [Q]` | its icon |
| Canned Prompt | sandbox, prompt (both required), folder (optional), Ask before starting (off) | `start --sandbox S --prompt P [--folder F] [-y]`; a check mark when it started | its icon |
| Sandbox | sandbox (required) | `open --sandbox S` | its agent and state on the image; the title is yours to set |
| Open Project | project (required), from `projects`, grouped by sandbox | `project NAME --sandbox S` | its icon |
| Artifacts | none | `artifacts` | its icon |
| Quick Panel | none | `quick-panel` | its icon |

`-y` is sent unless "Ask before starting" is on. A folder must be absolute; a leading `~/` is expanded to the home
folder, since `run command` is sent without `in directory` and Narwhal treats a relative path as invalid.

A key missing a required setting shows the alert triangle when pressed and sends nothing.

## Sandbox key states

| State | When | Image |
|---|---|---|
| running | its line says `running` | the agent's mark, green dot |
| stopped | its line says `stopped` | the agent's mark at half opacity, grey dot |
| unknown | its line says `unknown` | the agent's mark, amber dot |
| missing | Narwhal is running and lists no sandbox by that name | "Not found" |
| narwhal off | Narwhal is not running | "Narwhal off", dimmed |
| unavailable | Narwhal is not installed, cannot be scripted, or the poll failed | "Unavailable" |
| unset | no sandbox chosen | "Choose a sandbox" |

The agent's mark is drawn as Narwhal's sidebar draws it, the logo in the agent's brand colour at 62% of its tile, but the
tile is dark and sits on the app icon's tile every key has, so marks in blue brand colours still stand out. The tile is
centred on the key, with the status dot on its corner. Hermes is a picture filling its tile. An
agent with no mark (Droid, Shell, or one Narwhal doesn't know) gets the glyph Narwhal uses. The marks are copied from
Narwhal into `assets/agents` (licences in `assets/agents/LICENSES.md`); `scripts/agent-marks.mjs` pairs them with
Narwhal's agent names and colours in `src/keys/agent-marks.ts`.

Stream Deck draws key images with Qt SVG, which implements SVG Tiny 1.2 and silently skips what it doesn't support:
nested `<svg>` elements, `clipPath`, and `<tspan>` placed with x and y. So a mark is a scaled `<g>`, Hermes's corners
are painted over in the key's gradient, and each line of text is its own `<text>`. A test keeps those out of every
image.

## Components

| Unit | Does | Depends on |
|---|---|---|
| `src/narwhal/osascript.ts` | `Exec` type and the real implementation: spawns a process, writes stdin, collects stdout, stderr and exit code, with a timeout. | `node:child_process` |
| `src/narwhal/errors.ts` | `NarwhalError` (`declined`, `unavailable`, `failed`) and `parseOsascriptError(stderr)`, which cleans the message as `scripts/narwhal` does. | none |
| `src/narwhal/client.ts` | `NarwhalClient`: `run(words)`, `snapshot()`, `activate()`. Holds the two scripts. | `Exec`, `errors`, `sandboxes` |
| `src/narwhal/sandboxes.ts` | `SandboxInfo`, `Snapshot`, `parseSandboxLines(text)`. | none |
| `src/narwhal/watcher.ts` | `SandboxWatcher`: `watch(listener)` returns an unsubscribe; polls every 5 seconds while anyone watches, one fetch at a time; `refresh()` fetches now. | `Snapshot` |
| `src/keys/commands.ts` | Pure functions from each key's settings to the words it sends, or the reason it can't send. | none |
| `src/keys/sandbox-key.ts` | `sandboxKeyState(snapshot, name)` and `sandboxKeyImage(state)` (an SVG string). | `Snapshot` |
| `src/keys/inspector.ts` | `sandboxItems(result, current, allowNone)`: the items a settings panel's sandbox list shows. | `SandboxInfo` |
| `src/actions/*.ts` | One `SingletonAction` per key; thin, calling the units above. | SDK, units above |
| `src/plugin.ts` | Makes one client and one watcher, registers the actions, connects. | all |

## Talking to Narwhal

The command script, read from stdin with `osascript -` so every later argument reaches `argv` untouched:

```applescript
on run argv
	with timeout of 600 seconds
		tell application id "com.docker.narwhal" to run command argv
	end timeout
end run
```

The status script returns a sentinel line, which has no tabs and so can't be a sandbox line, when Narwhal is not
running, and asks it for `sandboxes` only when it is:

```applescript
on run argv
	if application id "com.docker.narwhal" is running then
		tell application id "com.docker.narwhal" to return run command {"sandboxes"}
	end if
	return "narwhal-not-running"
end run
```

Process timeouts: 610 seconds for commands (a `start` waits for its confirmation), 20 seconds for status.

## Errors

| osascript says | Error | Message |
|---|---|---|
| number −128 | `declined` | Narwhal's message |
| "Can't get application" or −10814, −1728, −2700 at compile time | `unavailable` | "Narwhal isn't installed." |
| a syntax error (−2740, −2741) or "Can't continue" (−1708): Narwhal has no `run command`, so the script doesn't compile, or compiles as AppleScript's own `run` | `unavailable` | "This version of Narwhal can't be driven from Stream Deck. Update Narwhal." |
| anything else | `failed` | Narwhal's message, cleaned |

A `declined` press does nothing more: the person said no. Any other error shows the alert triangle and is logged
through the plugin's logger.

## Settings panels

New Session, Canned Prompt and Sandbox list sandboxes with `sdpi-select datasource="sandboxes"`. The plugin answers
from `run(["sandboxes"])`, which launches Narwhal if needed, since the person is setting up a Narwhal key. New Session
adds a "None" item. A chosen sandbox no longer listed stays as an item marked "not found", so opening the panel does not
clear it. When the list can't be read, the panel shows one disabled item with the reason.

## Known gaps

- Narwhal names the asker in a confirmation by the sending process; through `run command` that reads "The narwhal
  command". Phase 2 can let Narwhal name Stream Deck.
- `npm audit` reports `zod` 3 under `@elgato/streamdeck`; the fix is `zod` 4, which the SDK does not support yet. The
  plugin validates only messages from the local Stream Deck app.

## Tests

Vitest, on the pure units, with a fake `Exec`:

| Test | Covers |
|---|---|
| `errors.test.ts` | −128 is `declined`; missing app and syntax errors are `unavailable` with their messages; other errors are `failed` with the cleaned message. |
| `client.test.ts` | `run` passes `-` then the words, and the command script on stdin; returns trimmed stdout; throws parsed errors. `snapshot` maps the sentinel, lines, and errors. `activate` runs `open -b`. |
| `sandboxes.test.ts` | Lines parse; blank output is no sandboxes; malformed lines are skipped. |
| `watcher.test.ts` | First watcher fetches at once and starts the timer; the last unsubscribe stops it; ticks don't overlap; listeners get the latest snapshot. |
| `commands.test.ts` | Each key's words; canned prompt requires sandbox and prompt, adds `-y` unless asked, expands `~/`, rejects a relative folder. |
| `sandbox-key.test.ts` | Each state from a snapshot; each image is valid SVG naming what it should. |
| `inspector.test.ts` | Items for a list, with None, with a vanished current sandbox, and for an error. |

Manually, with Narwhal built from `feat/scripting`: link the plugin with `streamdeck link`, press each key, and check a
Sandbox key follows a sandbox started and stopped in Narwhal and shows "Narwhal off" after quitting Narwhal.
