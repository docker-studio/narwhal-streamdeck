import { describe, expect, it } from "vitest";

import { parseSandboxLines } from "../src/narwhal/sandboxes";

describe("parseSandboxLines", () => {
	it("reads one sandbox per tab-separated line", () => {
		const text = "api\tClaude Code\trunning\tprompt\nweb\tCodex\tstopped\tno-prompt";

		expect(parseSandboxLines(text)).toEqual([
			{ name: "api", agent: "Claude Code", status: "running", takesPrompt: true },
			{ name: "web", agent: "Codex", status: "stopped", takesPrompt: false }
		]);
	});

	it("reads blank output as no sandboxes", () => {
		expect(parseSandboxLines("\n")).toEqual([]);
	});

	it("skips lines that aren't sandbox lines", () => {
		expect(parseSandboxLines("hello\napi\tClaude Code\tunknown\tno-prompt")).toEqual([
			{ name: "api", agent: "Claude Code", status: "unknown", takesPrompt: false }
		]);
	});
});
