import { describe, expect, it } from "vitest";

import { projectValue } from "../src/keys/commands";
import { projectItems, sandboxItems } from "../src/keys/inspector";
import type { ProjectInfo } from "../src/narwhal/projects";
import type { SandboxInfo } from "../src/narwhal/sandboxes";

const projects: ProjectInfo[] = [
	{ name: "Billing", sandbox: "api", folder: "/src/billing" },
	{ name: "Docs", sandbox: "web", folder: "" },
	{ name: "Payments", sandbox: "api", folder: "/src/payments" }
];

describe("projectItems", () => {
	it("groups the projects under their sandboxes", () => {
		expect(projectItems({ projects }, undefined)).toEqual([
			{
				label: "api",
				children: [
					{ value: projectValue({ name: "Billing", sandbox: "api" }), label: "Billing" },
					{ value: projectValue({ name: "Payments", sandbox: "api" }), label: "Payments" }
				]
			},
			{ label: "web", children: [{ value: projectValue({ name: "Docs", sandbox: "web" }), label: "Docs" }] }
		]);
	});

	it("keeps a chosen project that's no longer listed", () => {
		const gone = projectValue({ name: "Old", sandbox: "api" });

		expect(projectItems({ projects: [] }, gone)).toEqual([{ value: gone, label: "Old · not found" }]);
	});

	it("shows why the list couldn't be read, keeping the choice", () => {
		const chosen = projectValue({ name: "Billing", sandbox: "api" });

		expect(projectItems({ problem: "Narwhal isn't installed." }, chosen)).toEqual([
			{ value: chosen, label: "Billing" },
			{ value: "", label: "Narwhal isn't installed.", disabled: true }
		]);
	});

	it("says when there are no projects", () => {
		expect(projectItems({ projects: [] }, undefined)).toEqual([{ value: "", label: "Narwhal has no projects", disabled: true }]);
	});
});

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
