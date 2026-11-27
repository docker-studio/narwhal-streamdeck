import { describe, expect, it } from "vitest";

import type { Snapshot } from "../src/narwhal/sandboxes";
import { sandboxKeyImage, sandboxKeyState } from "../src/keys/sandbox-key";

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
	it("shows the agent and a dot coloured by status", () => {
		const running = svg(sandboxKeyImage({ kind: "sandbox", status: "running", agent: "Claude Code" }));
		const stopped = svg(sandboxKeyImage({ kind: "sandbox", status: "stopped", agent: "Codex" }));

		expect(running).toMatch(/^<svg [^>]*viewBox="0 0 144 144"[\s\S]*<\/svg>$/);
		expect(running).toContain(">Claude Code</text>");
		expect(running).not.toEqual(stopped.replace("Codex", "Claude Code"));
	});

	it("escapes the agent's name", () => {
		expect(svg(sandboxKeyImage({ kind: "sandbox", status: "running", agent: "A&B <x>" }))).toContain(">A&amp;B &lt;x&gt;</text>");
	});

	it("names each other state", () => {
		expect(svg(sandboxKeyImage({ kind: "missing" }))).toContain("Not found");
		expect(svg(sandboxKeyImage({ kind: "narwhal-off" }))).toContain("Narwhal off");
		expect(svg(sandboxKeyImage({ kind: "unavailable", message: "x" }))).toContain("Unavailable");
		expect(svg(sandboxKeyImage({ kind: "unset" }))).toContain("Choose a");
	});
});
