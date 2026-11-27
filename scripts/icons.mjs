// Writes the action list icons (white on transparent, as Stream Deck requires) and the key images (white on the
// banner's blue gradient) from one set of 24 × 24 stroke glyphs. Run with `node scripts/icons.mjs` after changing a glyph.
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";

const plugin = "com.docker.narwhal.streamdeck.sdPlugin";
const background =
	`<defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">` +
	`<stop offset="0" stop-color="#4150E4"/><stop offset="1" stop-color="#6E7DF8"/></linearGradient></defs>` +
	`<rect width="144" height="144" fill="url(#bg)"/>`;

const glyphs = {
	open: `<path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>`,
	"new-session": `<path d="M12 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.375 2.625a1 1 0 0 1 3 3l-9.013 9.014a2 2 0 0 1-.853.505l-2.873.84a.5.5 0 0 1-.62-.62l.84-2.873a2 2 0 0 1 .506-.852z"/>`,
	search: `<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>`,
	"canned-prompt": `<path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z"/>`,
	sandbox: `<path d="M11 21.73a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73z"/><path d="M12 22V12"/><path d="M3.29 7 12 12l8.71-5"/><path d="m7.5 4.27 9 5.15"/>`,
	artifacts: `<path d="M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z"/><path d="m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65"/><path d="m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65"/>`,
	"quick-panel": `<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18"/>`
};

const category = `<path d="M12 8V4H8"/><rect x="4" y="8" width="16" height="12" rx="2"/><path d="M2 14h2"/><path d="M20 14h2"/><path d="M15 13v2"/><path d="M9 13v2"/>`;

const stroke = `fill="none" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"`;

function listIcon(glyph) {
	return `<svg xmlns="http://www.w3.org/2000/svg" width="56" height="56" viewBox="0 0 24 24" ${stroke}>${glyph}</svg>\n`;
}

function keyImage(glyph) {
	return (
		`<svg xmlns="http://www.w3.org/2000/svg" width="144" height="144" viewBox="0 0 144 144">` +
		background +
		`<g transform="translate(42 42) scale(2.5)" ${stroke}>${glyph}</g></svg>\n`
	);
}

function write(file, contents) {
	mkdirSync(path.dirname(file), { recursive: true });
	writeFileSync(file, contents);
}

// Open Narwhal's key is Narwhal's app icon (key.png and key@2x.png), not a glyph.
const keysFromAppIcon = new Set(["open"]);

for (const [name, glyph] of Object.entries(glyphs)) {
	write(path.join(plugin, "imgs/actions", name, "icon.svg"), listIcon(glyph));
	if (!keysFromAppIcon.has(name)) {
		write(path.join(plugin, "imgs/actions", name, "key.svg"), keyImage(glyph));
	}
}
write(path.join(plugin, "imgs/plugin/category-icon.svg"), listIcon(category));
