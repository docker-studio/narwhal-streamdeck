# Development

You need Node 24 and the Stream Deck app 7.1 or newer. Turn on developer mode once, so Stream Deck can restart the
plugin when it changes:

```sh
npx streamdeck dev
```

## Build and run

```sh
npm install
npm test            # unit tests
npm run typecheck
npm run build       # bundles src/ into the plugin's bin/
npx streamdeck link com.docker.narwhal.streamdeck.sdPlugin   # once: install the plugin folder into Stream Deck
npm run watch       # rebuild and restart the plugin on change
npm run validate    # Elgato's manifest and layout checks
npm run pack        # dist/com.docker.narwhal.streamdeck.streamDeckPlugin, with the notices inside
```

To try the keys end to end you need a Narwhal that can be scripted: a release newer than 0.13.0, or a build of
`docker/narwhal` from after [#475](https://github.com/docker/narwhal/pull/475).

## Releasing

Push a `v*` tag on a commit on `main`, such as `v0.2.0`. The release workflow tests the plugin, checks
`THIRD_PARTY_NOTICES.txt` is current, packs it with the tag's version in the manifest, and publishes the
`.streamDeckPlugin` and a `SHA256SUMS` as a GitHub release.

`scripts/release-notes.sh` writes the release's notes: how to install it, the highlights in `docs/releases/<tag>.md`
if you wrote some, and every commit since the release before, grouped as New, Fixed, Faster, Look and Behind the
scenes by its Conventional Commits type. Run the workflow by hand first to read them in its artifact, before anyone sees
them on the release. Stream Deck versions are numbers only, so tags like
`v0.2.0-beta` are refused. Running the workflow by hand from `main` packs the plugin as a workflow artifact without
publishing.

`package-lock.json` points at registry.npmjs.org, so the runner can install. If npm writes your own registry into it,
put the public URLs back before committing.

## How it talks to Narwhal

Each key runs `osascript` with one fixed script that sends Narwhal's `run command` with the key's words, the same words
the `narwhal` shell command takes (`start --sandbox api --prompt "…" -y`). The words are passed as arguments, never
written into the script. Sandbox keys poll every 5 seconds while they are on screen, and only ask Narwhal for its
sandboxes when it is already running, so they never launch it.

The design is in [docs/superpowers/specs/2026-11-27-stream-deck-plugin-design.md](superpowers/specs/2026-11-27-stream-deck-plugin-design.md).

## Generated files

Run each script from the repository root.

- Key and action list icons: they are the SF Symbols Narwhal shows for each command, listed in `scripts/icons.swift`.
  After changing one, run `swiftc -O scripts/icons.swift -o /tmp/icons && /tmp/icons` on macOS 14 or later. The plugin
  icon and the Open Narwhal key are Narwhal's app icon; the category icon is [Lucide](https://lucide.dev)'s bot.
- Agent marks: they are copied from Narwhal into `assets/agents`, with their licences in `assets/agents/LICENSES.md`.
  After changing one, run `node scripts/agent-marks.mjs` to regenerate `src/keys/agent-marks.ts`.
- `THIRD_PARTY_NOTICES.txt`: run `npm run notices` after changing a dependency or a vendored file. It lists the
  packages bundled into `bin/plugin.js`, and the vendored files listed in `scripts/third-party-notices.mjs` with their
  licences in `assets/licenses`.
- `.github/banner.png`: run `node scripts/banner.mjs`. It needs Google Chrome, and Narwhal's Onest font from a Narwhal
  checkout beside this one (or set `ONEST` to the font's path).

`ui/sdpi-components.js` is [sdpi-components](https://sdpi-components.dev) v4.0.1, kept here so settings panels load
nothing from the web.

## Known issues

`npm audit` reports `zod` 3 under `@elgato/streamdeck`. The fix is `zod` 4, which the SDK doesn't support yet; the
plugin only validates messages from the local Stream Deck app.
