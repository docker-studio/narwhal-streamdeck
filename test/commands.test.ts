import { describe, expect, it } from "vitest";

import { cannedPromptCommand, newSessionCommand, projectCommand, projectValue, sandboxCommand, searchCommand } from "../src/keys/commands";

describe("projectCommand", () => {
	it("opens the chosen project in its sandbox", () => {
		expect(projectCommand({ project: projectValue({ name: "Billing", sandbox: "api" }) })).toEqual({
			words: ["project", "Billing", "--sandbox", "api"]
		});
	});

	it("needs a project", () => {
		expect(projectCommand({})).toEqual({ problem: "Choose a project for this key." });
		expect(projectCommand({ project: "not a project value" })).toEqual({ problem: "Choose a project for this key." });
	});
});

describe("newSessionCommand", () => {
	it("opens a blank start page with no settings", () => {
		expect(newSessionCommand({})).toEqual({ words: ["new"] });
	});

	it("fills in the prompt and sandbox", () => {
		expect(newSessionCommand({ prompt: "Fix the build", sandbox: "api" })).toEqual({
			words: ["new", "--prompt", "Fix the build", "--sandbox", "api"]
		});
	});

	it("leaves out blank settings", () => {
		expect(newSessionCommand({ prompt: "  ", sandbox: "" })).toEqual({ words: ["new"] });
	});
});

describe("searchCommand", () => {
	it("opens search empty or with the query", () => {
		expect(searchCommand({})).toEqual({ words: ["search"] });
		expect(searchCommand({ query: "flaky test" })).toEqual({ words: ["search", "flaky test"] });
	});
});

describe("sandboxCommand", () => {
	it("opens the chosen sandbox", () => {
		expect(sandboxCommand({ sandbox: "api" })).toEqual({ words: ["open", "--sandbox", "api"] });
	});

	it("needs a sandbox", () => {
		expect(sandboxCommand({})).toEqual({ problem: "Choose a sandbox for this key." });
	});
});

describe("cannedPromptCommand", () => {
	const home = "/Users/me";

	it("starts without asking by default", () => {
		expect(cannedPromptCommand({ sandbox: "api", prompt: "Review the open PR" }, home)).toEqual({
			words: ["start", "--sandbox", "api", "--prompt", "Review the open PR", "-y"]
		});
	});

	it("lets Narwhal ask when the key says so", () => {
		expect(cannedPromptCommand({ sandbox: "api", prompt: "Go", ask: true }, home)).toEqual({
			words: ["start", "--sandbox", "api", "--prompt", "Go"]
		});
	});

	it("sends an absolute folder, expanding ~/", () => {
		expect(cannedPromptCommand({ sandbox: "api", prompt: "Go", folder: "~/src/api" }, home)).toEqual({
			words: ["start", "--sandbox", "api", "--prompt", "Go", "--folder", "/Users/me/src/api", "-y"]
		});
		expect(cannedPromptCommand({ sandbox: "api", prompt: "Go", folder: "/work/api" }, home)).toMatchObject({
			words: expect.arrayContaining(["--folder", "/work/api"])
		});
	});

	it("refuses a relative folder", () => {
		expect(cannedPromptCommand({ sandbox: "api", prompt: "Go", folder: "src/api" }, home)).toEqual({
			problem: "The folder must be a full path, such as ~/src/api."
		});
	});

	it("needs a sandbox and a prompt", () => {
		expect(cannedPromptCommand({ prompt: "Go" }, home)).toEqual({ problem: "Choose a sandbox for this key." });
		expect(cannedPromptCommand({ sandbox: "api", prompt: " " }, home)).toEqual({ problem: "Write the prompt this key sends." });
	});
});
