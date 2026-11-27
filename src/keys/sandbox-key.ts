import type { Snapshot } from "../narwhal/sandboxes";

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

const narwhalBlue = "#4553E8";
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

function message(lines: string[], opacity = 1): string {
	const top = 72 - (lines.length - 1) * 12;
	const spans = lines.map((line, index) => `<tspan x="72" y="${top + index * 24}">${escape(line)}</tspan>`).join("");
	return key(slate, `<text ${font} font-size="20" font-weight="600" text-anchor="middle" opacity="${opacity}">${spans}</text>`);
}

export function sandboxKeyImage(state: SandboxKeyState): string {
	switch (state.kind) {
		case "sandbox":
			return key(
				state.status === "running" ? narwhalBlue : slate,
				`<text ${font} x="72" y="36" font-size="18" text-anchor="middle" opacity="0.85">${escape(state.agent)}</text>` +
					`<circle cx="38" cy="72" r="10" fill="${dotColors[state.status]}"/>` +
					`<text ${font} x="56" y="79" font-size="20" font-weight="600">${state.status}</text>`
			);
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
