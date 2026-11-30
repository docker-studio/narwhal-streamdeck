#!/usr/bin/env bash
# The notes for a release, on standard output as Markdown: when it was released and how to install it, the release's
# own highlights from docs/releases/<tag>.md when there are any, then every commit on main since the release before,
# grouped by its Conventional Commits type. GitHub's own notes list pull requests only, and this plugin's changes
# arrive as commits straight to main.
#
#   scripts/release-notes.sh <tag> <owner/repo> [ref]
#
# `ref` is where the release ends, the tag by default; a manual run of the release workflow passes HEAD, before
# there is a tag. Needs git history back to the previous tag (fetch-depth: 0 in CI).
set -euo pipefail

cd "$(dirname "${BASH_SOURCE[0]}")/.."

TAG="${1:?usage: release-notes.sh <tag> <owner/repo> [ref]}"
REPO="${2:?usage: release-notes.sh <tag> <owner/repo> [ref]}"
REF="${3:-$TAG}"
PLUGIN="com.docker.narwhal.streamdeck.streamDeckPlugin"
DOWNLOAD="https://github.com/${REPO}/releases/download/${TAG}"

# The release before this one: the nearest v* tag behind it, other than this one.
PREV="$(git describe --tags --abbrev=0 --match 'v*' --exclude "$TAG" "${REF}^" 2>/dev/null || true)"

if [ -n "$PREV" ]; then
	COUNT="$(git rev-list --count --first-parent --no-merges "${PREV}..${REF}")"
	echo "*Released $(date -u '+%-d %B %Y') · ${COUNT} change$([ "$COUNT" = 1 ] || echo s) since ${PREV#v}*"
else
	echo "*Released $(date -u '+%-d %B %Y') · the first release*"
fi
echo
echo "## Install"
echo
echo "**Plugin:** [${PLUGIN}](${DOWNLOAD}/${PLUGIN}) · **Checksums:** [SHA256SUMS](${DOWNLOAD}/SHA256SUMS)"
echo
# One line per paragraph: GitHub shows each line break in a release's notes.
echo "Needs the Stream Deck app 7.1 or newer on macOS 14 or newer, and a Narwhal that can be driven from Stream Deck: a release newer than 0.13.0. Open the file and Stream Deck installs the plugin, or updates the one you have."

if [ -f "docs/releases/${TAG}.md" ]; then
	echo
	cat "docs/releases/${TAG}.md"
fi

# The first release has its highlights instead: every commit before it is how the plugin came to be.
[ -n "$PREV" ] || exit 0

# A commit's subject without its type, scope first in bold as Narwhal's notes have it: "**Sandbox** · draw …".
line() {
	local sha="$1" subject="$2" scope="" text
	text="$(sed -E 's/^[a-z]+(\([^)]*\))?!?: //' <<<"$subject")"
	if [[ "$subject" =~ ^[a-z]+\(([^\)]+)\) ]]; then
		scope="${BASH_REMATCH[1]}"
		scope="**$(tr '[:lower:]' '[:upper:]' <<<"${scope:0:1}")${scope:1}** · "
	fi
	text="$(tr '[:lower:]' '[:upper:]' <<<"${text:0:1}")${text:1}"
	echo "- ${scope}${text} in [\`${sha}\`](https://github.com/${REPO}/commit/${sha})"
}

COMMITS="$(git log --first-parent --no-merges --reverse --format='%h%x09%s' "${PREV}..${REF}")"
for group in "feat:New" "fix:Fixed" "perf:Faster" "style:Look"; do
	type="${group%%:*}"
	lines="$(grep -E "^[0-9a-f]+	${type}(\(|!|:)" <<<"$COMMITS" || true)"
	[ -n "$lines" ] || continue
	echo
	echo "## ${group#*:}"
	echo
	while IFS=$'\t' read -r sha subject; do line "$sha" "$subject"; done <<<"$lines"
done
other="$(grep -vE "^[0-9a-f]+	(feat|fix|perf|style)(\(|!|:)" <<<"$COMMITS" || true)"
if [ -n "$other" ]; then
	echo
	echo "## Behind the scenes"
	echo
	while IFS=$'\t' read -r sha subject; do line "$sha" "$subject"; done <<<"$other"
fi
echo
echo "**Full changelog:** [${PREV}...${TAG}](https://github.com/${REPO}/compare/${PREV}...${TAG})"
