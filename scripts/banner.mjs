// Writes .github/banner.png, the README's banner, in the style of docker-studio/narwhal's: the name, a tagline, and a
// Stream Deck showing the plugin's real keys. Headless Chrome renders the SVG ($CHROME, or Google Chrome's default
// path on macOS). Onest is read from a Narwhal checkout beside this one, or from $ONEST.
import nodeResolve from "@rollup/plugin-node-resolve";
import typescript from "@rollup/plugin-typescript";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { rollup } from "rollup";

const imgs = "com.docker.narwhal.streamdeck.sdPlugin/imgs/actions";
const onest = readFileSync(process.env.ONEST ?? "../sbxdd/Resources/Fonts/Onest.ttf").toString("base64");

const bundle = await rollup({ input: "src/keys/sandbox-key.ts", plugins: [typescript({ include: ["src/**/*.ts"] }), nodeResolve()] });
const { output } = await bundle.generate({ format: "es" });
await bundle.close();
const { sandboxKeyImage } = await import(`data:text/javascript;base64,${Buffer.from(output[0].code).toString("base64")}`);

const file = (name, type) => `data:${type};base64,${readFileSync(path.join(imgs, name)).toString("base64")}`;
const keys = [
	{ href: file("open/key@2x.png", "image/png") },
	{ href: file("new-session/key.svg", "image/svg+xml") },
	{ href: file("search/key.svg", "image/svg+xml") },
	{ href: file("canned-prompt/key.svg", "image/svg+xml") },
	{ href: sandboxKeyImage({ kind: "sandbox", status: "running", agent: "Claude Code" }), title: "api" },
	{ href: sandboxKeyImage({ kind: "sandbox", status: "stopped", agent: "Codex" }), title: "web" },
	{ href: file("artifacts/key.svg", "image/svg+xml") },
	{ href: file("quick-panel/key.svg", "image/svg+xml") }
];

const key = 150;
const gap = 26;
const pad = 44;
const deck = { x: 1590, y: 113, width: 4 * key + 3 * gap + 2 * pad, height: 2 * key + gap + 2 * pad };

const keyTiles = keys
	.map(({ href, title }, index) => {
		const x = deck.x + pad + (index % 4) * (key + gap);
		const y = deck.y + pad + Math.floor(index / 4) * (key + gap);
		return (
			`<clipPath id="k${index}"><rect x="${x}" y="${y}" width="${key}" height="${key}" rx="22"/></clipPath>` +
			`<g clip-path="url(#k${index})"><rect x="${x}" y="${y}" width="${key}" height="${key}" fill="#000"/>` +
			`<image href="${href.replaceAll('"', "&quot;")}" x="${x}" y="${y}" width="${key}" height="${key}"/>` +
			(title
				? `<text x="${x + key / 2}" y="${y + key - 12}" font-family="Onest" font-size="22" font-weight="500" fill="#fff" text-anchor="middle">${title}</text>`
				: "") +
			`</g>`
		);
	})
	.join("");

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="2560" height="640" viewBox="0 0 2560 640">
<defs>
	<style>@font-face { font-family: Onest; src: url(data:font/ttf;base64,${onest}); font-weight: 100 900; }</style>
	<linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
		<stop offset="0" stop-color="#4150E4"/>
		<stop offset="1" stop-color="#6272F6"/>
	</linearGradient>
</defs>
<rect width="2560" height="640" fill="url(#bg)"/>
<text x="210" y="280" font-family="Onest" font-size="136" font-weight="600" fill="#fff">Narwhal</text>
<rect x="776" y="211" width="270" height="61" rx="12" fill="#fff" fill-opacity="0.18"/>
<text x="911" y="255" font-family="Onest" font-size="38" font-weight="500" fill="#fff" text-anchor="middle">Stream Deck</text>
<text font-family="Onest" font-size="54" font-weight="400" fill="#fff" fill-opacity="0.92">
	<tspan x="210" y="390">Open Narwhal, start sessions and see</tspan>
	<tspan x="210" y="460">your sandboxes from the keys on your desk</tspan>
</text>
<rect x="${deck.x}" y="${deck.y}" width="${deck.width}" height="${deck.height}" rx="48" fill="#12141C" stroke="#fff" stroke-opacity="0.18" stroke-width="3"/>
${keyTiles}
</svg>
`;

const dir = mkdtempSync(path.join(tmpdir(), "banner-"));
writeFileSync(path.join(dir, "banner.svg"), svg);
execFileSync(
	process.env.CHROME ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
	[
		"--headless",
		"--hide-scrollbars",
		"--force-device-scale-factor=1",
		"--window-size=2560,640",
		`--screenshot=${path.join(dir, "banner.png")}`,
		`file://${path.join(dir, "banner.svg")}`
	],
	{ stdio: "ignore" }
);
renameSync(path.join(dir, "banner.png"), ".github/banner.png");
