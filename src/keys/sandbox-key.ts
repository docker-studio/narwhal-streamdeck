import type { Snapshot } from "../narwhal/sandboxes";
import { type AgentMark, agentMarks, fallbackAgentMark } from "./agent-marks";

export type SandboxStatus = "running" | "stopped" | "unknown";

export type SandboxKeyState =
	| { kind: "sandbox"; status: SandboxStatus; agent: string }
	| { kind: "missing" }
	| { kind: "narwhal-off" }
	| { kind: "unavailable"; message: string }
	| { kind: "unset" }
	| { kind: "loading" };

export function sandboxKeyState(snapshot: Snapshot | undefined, name: string | undefined): SandboxKeyState {
	const wanted = name?.trim();
	if (!wanted) {
		return { kind: "unset" };
	}
	if (snapshot === undefined) {
		return { kind: "loading" };
	}
	if (snapshot.narwhal === "not-running") {
		return { kind: "narwhal-off" };
	}
	if (snapshot.narwhal === "unavailable") {
		return { kind: "unavailable", message: snapshot.message };
	}
	const sandbox = snapshot.sandboxes.find((candidate) => candidate.name === wanted);
	if (sandbox === undefined) {
		return { kind: "missing" };
	}
	const status: SandboxStatus = sandbox.status === "running" || sandbox.status === "stopped" ? sandbox.status : "unknown";
	return { kind: "sandbox", status, agent: sandbox.agent };
}

// Stream Deck draws key images with Qt SVG, which implements SVG Tiny 1.2: no nested <svg>, no clipPath, and no <tspan>
// placed with x and y. Anything it skips draws nothing.

// The other keys' gradient (scripts/icons.swift), with a dark tile so marks in blue brand colours still stand out. In user
// space, so the corners that round a picture (pictureCorners) take the same colour as the key behind them.
const background =
	`<defs><linearGradient id="bg" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="144" y2="144">` +
	`<stop offset="0" stop-color="#4150E4"/><stop offset="1" stop-color="#6E7DF8"/></linearGradient></defs>` +
	`<rect width="144" height="144" fill="url(#bg)"/>`;
const tileColor = "#1B1E2B";
const dotRing = "#5868EF";
const dotColors: Record<SandboxStatus, string> = { running: "#34D399", stopped: "#9CA3AF", unknown: "#FBBF24" };
const font = `font-family="-apple-system, system-ui, sans-serif" fill="#FFFFFF"`;

function escape(text: string): string {
	return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function key(body: string): string {
	const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="144" height="144" viewBox="0 0 144 144">${background}${body}</svg>`;
	return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

// Fits a viewBox into the mark's 47 × 47 square, centred, as a transform.
function place(viewBox: string): string {
	const [minX, minY, width, height] = viewBox.split(/[\s,]+/).map(Number);
	const scale = 47 / Math.max(width, height);
	const x = 48.5 + (47 - width * scale) / 2 - minX * scale;
	const y = 48.5 + (47 - height * scale) / 2 - minY * scale;
	return `transform="translate(${x} ${y}) scale(${scale})"`;
}

// The parts of the tile's square outside its rounded corners, painted over a picture in the key's own gradient.
const pictureCorners =
	`<path fill="url(#bg)" d="M34 34H52A18 18 0 0 0 34 52Z"/><path fill="url(#bg)" d="M110 34V52A18 18 0 0 0 92 34Z"/>` +
	`<path fill="url(#bg)" d="M110 110H92A18 18 0 0 0 110 92Z"/><path fill="url(#bg)" d="M34 110V92A18 18 0 0 0 52 110Z"/>`;

// The mark fills 62% of its tile, as in Narwhal's sidebar; a picture fills the whole tile, with its corners rounded.
function markBody({ color, mark }: AgentMark): string {
	switch (mark.type) {
		case "path":
			return (
				`<g ${place(mark.viewBox)} fill="${color}"${mark.evenOdd ? ` fill-rule="evenodd"` : ""}>` +
				mark.paths.map((d) => `<path d="${d}"/>`).join("") +
				`</g>`
			);
		case "stroke":
			return (
				`<g ${place("0 0 24 24")} fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">` +
				`${mark.body}</g>`
			);
		case "picture":
			return `<image href="${mark.href}" x="34" y="34" width="76" height="76"/>${pictureCorners}`;
	}
}

function message(lines: string[], opacity = 1): string {
	const top = 79 - (lines.length - 1) * 12;
	const texts = lines
		.map((line, index) => `<text x="72" y="${top + index * 24}" ${font} font-size="20" font-weight="600" text-anchor="middle">${escape(line)}</text>`)
		.join("");
	return key(`<g opacity="${opacity}">${texts}</g>`);
}

export function sandboxKeyImage(state: SandboxKeyState): string {
	switch (state.kind) {
		case "sandbox": {
			const agent = agentMarks[state.agent] ?? fallbackAgentMark;
			const tile = `<rect x="34" y="34" width="76" height="76" rx="18" fill="${tileColor}" fill-opacity="0.92"/>${markBody(agent)}`;
			return key(
				(state.status === "stopped" ? `<g opacity="0.5">${tile}</g>` : tile) +
					`<circle cx="106" cy="38" r="10" fill="${dotColors[state.status]}" stroke="${dotRing}" stroke-width="4"/>`
			);
		}
		case "missing":
			return message(["Not found"]);
		case "narwhal-off":
			return message(["Narwhal off"], 0.6);
		case "unavailable":
			return message(["Unavailable"]);
		case "unset":
			return message(["Choose a", "sandbox"]);
		case "loading":
			return message(["…"], 0.6);
	}
}
