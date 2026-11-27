// Writes THIRD_PARTY_NOTICES.txt: the parts of the plugin copied from elsewhere, then every npm package Rollup builds
// into bin/plugin.js, each with its licence as published. Run with `node scripts/third-party-notices.mjs` after changing
// a dependency or a vendored file.
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { rollup } from "rollup";

import config from "../rollup.config.mjs";

const rule = "-".repeat(78);

const vendored = [
	{
		title: "sdpi-components 4.0.1, for the settings panels (ui/sdpi-components.js)",
		url: "https://github.com/GeekyEggo/sdpi-components",
		licence: "assets/licenses/sdpi-components.txt"
	},
	{
		title: "Lit, built into sdpi-components.js",
		url: "https://lit.dev",
		licence: "assets/licenses/lit.txt"
	},
	{
		title: "Lucide, for the category icon and the glyphs of agents without a mark (imgs/plugin/category-icon.svg, src/keys/agent-marks.ts)",
		url: "https://lucide.dev",
		licence: "assets/licenses/lucide.txt"
	},
	{
		title: "Lobe Icons, for the agent marks in assets/agents",
		url: "https://github.com/lobehub/lobe-icons",
		licence: "assets/licenses/lobe-icons.txt"
	}
];

function packageRoot(file) {
	const parts = file.split(path.sep);
	const index = parts.lastIndexOf("node_modules");
	if (index === -1) {
		return undefined;
	}
	const length = parts[index + 1].startsWith("@") ? 3 : 2;
	return parts.slice(0, index + length).join(path.sep);
}

function licenceText(root) {
	const file = readdirSync(root).find((name) => /^(licen[sc]e|copying)(\.|$)/i.test(name));
	return file ? readFileSync(path.join(root, file), "utf8").trim() : undefined;
}

const bundle = await rollup({ ...config, plugins: config.plugins.filter((plugin) => plugin && plugin.name !== "terser") });
const roots = [...new Set(bundle.watchFiles.map(packageRoot).filter(Boolean))];
await bundle.close();

const packages = roots
	.filter((root) => existsSync(path.join(root, "package.json")))
	.map((root) => {
		const manifest = JSON.parse(readFileSync(path.join(root, "package.json"), "utf8"));
		const repository = typeof manifest.repository === "string" ? manifest.repository : manifest.repository?.url;
		return {
			name: manifest.name,
			version: manifest.version,
			licence: manifest.license ?? "no licence field",
			text: licenceText(root) ?? `The package carries no licence file.${repository ? ` Its source: ${repository}` : ""}`
		};
	})
	.sort((a, b) => a.name.localeCompare(b.name));

const sections = vendored.map(
	({ title, url, licence }) => `${title}\n${url}\n\n${readFileSync(licence, "utf8").trim()}\n`
);
sections.push(
	"The npm packages built into bin/plugin.js\n\n" +
		"Rollup puts the plugin's npm dependencies into the one file Stream Deck runs. Each is listed at the version that\n" +
		"file was built from, with its licence as published.\n\n\n" +
		packages.map(({ name, version, licence, text }) => `${name} ${version} (${licence})\n\n${text}\n`).join("\n\n")
);

writeFileSync(
	"THIRD_PARTY_NOTICES.txt",
	`Narwhal for Stream Deck includes the open-source software below, each under its own licence.\n\n\n${rule}\n\n` +
		sections.join(`\n\n${rule}\n\n`)
);

console.log(`${packages.length} packages: ${packages.map(({ name }) => name).join(", ")}`);
