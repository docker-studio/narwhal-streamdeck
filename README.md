![Project Narwhal for Stream Deck: open Narwhal, start sessions and see your sandboxes from the keys on your desk](.github/banner.png)

Narwhal for Stream Deck puts [Narwhal](https://github.com/docker-studio/narwhal) on the keys of an Elgato Stream Deck.
A key opens Narwhal, starts a session with a prompt you saved on it, or shows one of your sandboxes with its agent and
whether it's running.

The plugin is an alpha. It drives Narwhal through Narwhal's scripting, so it can do only what a script can: it opens
things and starts sessions, but it can't approve or deny what an agent asks.

| Key | What it does |
|---|---|
| Open Narwhal | Opens Narwhal, or brings it to the front. |
| New Session | Opens the start page, filled in with the key's prompt and sandbox. You press Start. |
| Search | Opens search, with the key's text if it has any. |
| Canned Prompt | Starts a session in a running sandbox with the key's prompt, and an optional folder. Shows a check mark once it started. Turn on "Ask before starting" to have Narwhal confirm first. |
| Sandbox | Shows the sandbox's agent mark, as Narwhal's sidebar does, with a dot for whether it's running, and opens it when pressed. |
| Open Project | Opens a project's page. Choose the project from Narwhal's list, grouped by sandbox. |
| Artifacts | Opens Artifacts. |
| Quick Panel | Opens the quick panel. |

## What you need

- A Mac on macOS 14 or newer, with the Stream Deck app 7.1 or newer
- Narwhal newer than 0.13.0. Older releases can't be driven from Stream Deck: every key shows the alert triangle.

## Install

1. Download `com.docker.narwhal.streamdeck.streamDeckPlugin` from
   [Releases](https://github.com/docker-studio/narwhal-streamdeck/releases).
2. Open it. Stream Deck installs the plugin and adds a Narwhal category to its list of actions.
3. Drag the keys you want onto your Stream Deck, and set them up in the panel under it.

The first key you press makes macOS ask whether Elgato Stream Deck may control Narwhal. Allow it. You can change your
answer later in System Settings > Privacy & Security > Automation.

To check a download, compare its checksum with the line in the release's `SHA256SUMS`:

```sh
shasum -a 256 com.docker.narwhal.streamdeck.streamDeckPlugin
```

To update, download the newer release and open it the same way.

## When a key fails

A key that fails shows the alert triangle. The reason is in the plugin's log, the newest file in
`~/Library/Application Support/com.elgato.StreamDeck/Plugins/com.docker.narwhal.streamdeck.sdPlugin/logs/`. A key that
asks Narwhal to confirm, and you decline, doesn't count as failing.

## Docs and feedback

Narwhal's docs are at [dockerstud.io/narwhal](https://dockerstud.io/narwhal/). Tell us what works and what doesn't on
[Discord](https://discord.gg/DmjQp39TUK), or [open an issue](https://github.com/docker-studio/narwhal-streamdeck/issues).
Problems in the Narwhal app itself go to [Narwhal's issues](https://github.com/docker-studio/narwhal/issues).

Report security problems privately to [security@docker.com](mailto:security@docker.com), not in an issue. See
[SECURITY.md](SECURITY.md).

To build the plugin yourself, see [docs/development.md](docs/development.md).

## Status

Narwhal for Stream Deck is an experiment from Docker Studio and isn't an official Docker product. It comes with no SLA,
no support commitment and no roadmap, and Docker's SOC 2 and ISO certifications don't cover it. Features can change or
go away between releases, and the project can stop at any time.

## License

Proprietary, © Docker Inc. See [LICENSE](LICENSE). The plugin includes open-source software under its own licences,
listed in [THIRD_PARTY_NOTICES.txt](THIRD_PARTY_NOTICES.txt).
