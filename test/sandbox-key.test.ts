import { describe, expect, it } from "vitest";

import { agentMarks } from "../src/keys/agent-marks";
import type { Snapshot } from "../src/narwhal/sandboxes";
import { type SandboxKeyState, sandboxKeyImage, sandboxKeyState } from "../src/keys/sandbox-key";

const snapshot: Snapshot = {
	narwhal: "running",
	sandboxes: [
		{ name: "api", agent: "Claude Code", status: "running", takesPrompt: true },
		{ name: "web", agent: "Codex", status: "stopped", takesPrompt: false },
		{ name: "odd", agent: "Gemini", status: "unknown", takesPrompt: false }
	]
};

function svg(image: string): string {
	expect(image.startsWith("data:image/svg+xml,")).toBe(true);
	return decodeURIComponent(image.slice("data:image/svg+xml,".length));
}

describe("sandboxKeyState", () => {
	it("follows the sandbox's status and agent", () => {
		expect(sandboxKeyState(snapshot, "api")).toEqual({ kind: "sandbox", status: "running", agent: "Claude Code" });
		expect(sandboxKeyState(snapshot, "web")).toEqual({ kind: "sandbox", status: "stopped", agent: "Codex" });
		expect(sandboxKeyState(snapshot, "odd")).toEqual({ kind: "sandbox", status: "unknown", agent: "Gemini" });
	});

	it("says when the sandbox is gone", () => {
		expect(sandboxKeyState(snapshot, "nope")).toEqual({ kind: "missing" });
	});

	it("says when Narwhal is off or can't be asked", () => {
		expect(sandboxKeyState({ narwhal: "not-running" }, "api")).toEqual({ kind: "narwhal-off" });
		expect(sandboxKeyState({ narwhal: "unavailable", message: "Narwhal isn't installed." }, "api")).toEqual({
			kind: "unavailable",
			message: "Narwhal isn't installed."
		});
	});

	it("asks for a sandbox before anything else", () => {
		expect(sandboxKeyState(snapshot, undefined)).toEqual({ kind: "unset" });
		expect(sandboxKeyState(undefined, " ")).toEqual({ kind: "unset" });
	});

	it("waits for the first snapshot", () => {
		expect(sandboxKeyState(undefined, "api")).toEqual({ kind: "loading" });
	});
});

describe("sandboxKeyImage", () => {
	it("draws the agent's mark in its brand colour, with a green dot when running", () => {
		const image = svg(sandboxKeyImage({ kind: "sandbox", status: "running", agent: "Claude Code" }));
		const claude = agentMarks["Claude Code"].mark;

		expect(image).toMatch(/^<svg [^>]*viewBox="0 0 144 144"[\s\S]*<\/svg>$/);
		expect(image).toContain('fill="#D97757"');
		expect(claude.type === "path" && image.includes(claude.paths[0])).toBe(true);
		expect(image).toContain('fill="#34D399"');
		expect(image).not.toContain('opacity="0.5"');
	});

	it("dims the mark and greys the dot when the sandbox is stopped", () => {
		const image = svg(sandboxKeyImage({ kind: "sandbox", status: "stopped", agent: "Codex" }));

		expect(image).toContain('fill="#10A37F"');
		expect(image).toContain('opacity="0.5"');
		expect(image).toContain('fill="#9CA3AF"');
	});

	it("draws an agent Narwhal has no mark for as a chip", () => {
		expect(svg(sandboxKeyImage({ kind: "sandbox", status: "unknown", agent: "Something New" }))).toContain('stroke="#8D99FF"');
	});

	it("draws Hermes as its picture", () => {
		expect(svg(sandboxKeyImage({ kind: "sandbox", status: "running", agent: "Hermes" }))).toContain('href="data:image/png;base64,');
	});

	it("uses only SVG that Stream Deck's renderer, Qt SVG Tiny 1.2, draws", () => {
		const states: SandboxKeyState[] = [
			...["Claude Code", "Codex", "Hermes", "Droid", "Something New"].map(
				(agent): SandboxKeyState => ({ kind: "sandbox", status: "running", agent })
			),
			{ kind: "sandbox", status: "stopped", agent: "Devin" },
			{ kind: "missing" },
			{ kind: "narwhal-off" },
			{ kind: "unavailable", message: "x" },
			{ kind: "unset" },
			{ kind: "loading" }
		];
		for (const state of states) {
			const image = svg(sandboxKeyImage(state));
			expect(image.match(/<svg[\s>]/g)).toHaveLength(1);
			expect(image).not.toContain("<clipPath");
			expect(image).not.toContain("<tspan");
		}
	});

	it("names each other state", () => {
		expect(svg(sandboxKeyImage({ kind: "missing" }))).toContain("Not found");
		expect(svg(sandboxKeyImage({ kind: "narwhal-off" }))).toContain("Narwhal off");
		expect(svg(sandboxKeyImage({ kind: "unavailable", message: "x" }))).toContain("Unavailable");
		expect(svg(sandboxKeyImage({ kind: "unset" }))).toContain("Choose a");
	});
});
