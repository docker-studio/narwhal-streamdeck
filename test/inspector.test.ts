import { describe, expect, it } from "vitest";

import { sandboxItems } from "../src/keys/inspector";
import type { SandboxInfo } from "../src/narwhal/sandboxes";

const sandboxes: SandboxInfo[] = [
	{ name: "api", agent: "Claude Code", status: "running", takesPrompt: true },
	{ name: "web", agent: "Codex", status: "stopped", takesPrompt: false }
];

describe("sandboxItems", () => {
	it("lists each sandbox with its agent and status", () => {
		expect(sandboxItems({ sandboxes }, "api", false)).toEqual([
			{ value: "api", label: "api · Claude Code · running" },
			{ value: "web", label: "web · Codex · stopped" }
		]);
	});

	it("starts with None when the key can do without a sandbox", () => {
		expect(sandboxItems({ sandboxes: [] }, undefined, true)).toEqual([{ value: "", label: "None" }]);
	});

	it("keeps a chosen sandbox that's no longer listed", () => {
		expect(sandboxItems({ sandboxes }, "old", false)).toEqual([
			{ value: "old", label: "old · not found" },
			{ value: "api", label: "api · Claude Code · running" },
			{ value: "web", label: "web · Codex · stopped" }
		]);
	});

	it("shows why the list couldn't be read, keeping the choice", () => {
		expect(sandboxItems({ problem: "Narwhal isn't installed." }, "api", false)).toEqual([
			{ value: "api", label: "api" },
			{ value: "", label: "Narwhal isn't installed.", disabled: true }
		]);
	});
});
