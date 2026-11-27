// Writes the action list icons (white on transparent, as Stream Deck requires) and the key images (white on Narwhal
// blue) from one set of 24 × 24 stroke glyphs. Run with `node scripts/icons.mjs` after changing a glyph.
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";

const plugin = "com.docker.narwhal.streamdeck.sdPlugin";
const blue = "#4553E8";

const glyphs = {
	open: `<path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>`,
	"new-session": `<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/><path d="M12 7v6"/><path d="M9 10h6"/>`,
	search: `<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>`,
	"canned-prompt": `<path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z"/>`,
	sandbox: `<path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/>`,
	artifacts: `<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M16 13H8"/><path d="M16 17H8"/><path d="M10 9H8"/>`,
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
		`<rect width="144" height="144" fill="${blue}"/>` +
		`<g transform="translate(42 28) scale(2.5)" ${stroke}>${glyph}</g></svg>\n`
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
