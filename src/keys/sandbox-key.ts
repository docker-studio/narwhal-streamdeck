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

const slate = "#2A2E40";
const dotColors: Record<SandboxStatus, string> = { running: "#34D399", stopped: "#9CA3AF", unknown: "#FBBF24" };
const font = `font-family="-apple-system, system-ui, sans-serif" fill="#FFFFFF"`;

function escape(text: string): string {
	return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function key(background: string, body: string): string {
	const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="144" height="144" viewBox="0 0 144 144"><rect width="144" height="144" fill="${background}"/>${body}</svg>`;
	return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

// The mark fills 62% of its tile, as in Narwhal's sidebar; a picture fills the whole tile, clipped to its corners.
function markBody({ color, mark }: AgentMark): string {
	const place = `x="48.5" y="48.5" width="47" height="47"`;
	switch (mark.type) {
		case "path":
			return (
				`<svg ${place} viewBox="${mark.viewBox}"><g fill="${color}"${mark.evenOdd ? ` fill-rule="evenodd"` : ""}>` +
				mark.paths.map((d) => `<path d="${d}"/>`).join("") +
				`</g></svg>`
			);
		case "stroke":
			return (
				`<svg ${place} viewBox="0 0 24 24"><g fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">` +
				`${mark.body}</g></svg>`
			);
		case "picture":
			return (
				`<clipPath id="tile"><rect x="34" y="34" width="76" height="76" rx="18"/></clipPath>` +
				`<image href="${mark.href}" x="34" y="34" width="76" height="76" clip-path="url(#tile)"/>`
			);
	}
}

function message(lines: string[], opacity = 1): string {
	const top = 72 - (lines.length - 1) * 12;
	const spans = lines.map((line, index) => `<tspan x="72" y="${top + index * 24}">${escape(line)}</tspan>`).join("");
	return key(slate, `<text ${font} font-size="20" font-weight="600" text-anchor="middle" opacity="${opacity}">${spans}</text>`);
}

export function sandboxKeyImage(state: SandboxKeyState): string {
	switch (state.kind) {
		case "sandbox": {
			const agent = agentMarks[state.agent] ?? fallbackAgentMark;
			const tile = `<rect x="34" y="34" width="76" height="76" rx="18" fill="${agent.color}" fill-opacity="0.16"/>${markBody(agent)}`;
			return key(
				slate,
				(state.status === "stopped" ? `<g opacity="0.5">${tile}</g>` : tile) +
					`<circle cx="106" cy="38" r="10" fill="${dotColors[state.status]}" stroke="${slate}" stroke-width="4"/>`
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
