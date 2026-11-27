import { describe, expect, it } from "vitest";

import { NarwhalClient } from "../src/narwhal/client";
import { NarwhalError } from "../src/narwhal/errors";
import type { Exec, ExecResult } from "../src/narwhal/osascript";

type Call = { file: string; args: string[]; input: string; timeoutMs: number };

function fakeExec(result: Partial<ExecResult>): { exec: Exec; calls: Call[] } {
	const calls: Call[] = [];
	const exec: Exec = async (file, args, input, timeoutMs) => {
		calls.push({ file, args, input, timeoutMs });
		return { code: 0, stdout: "", stderr: "", ...result };
	};
	return { exec, calls };
}

describe("NarwhalClient.run", () => {
	it("sends the words as arguments after the script read from stdin", async () => {
		const { exec, calls } = fakeExec({ stdout: "" });

		await new NarwhalClient(exec).run(["start", "--sandbox", "api", "--prompt", 'say "hi"', "-y"]);

		expect(calls).toHaveLength(1);
		expect(calls[0].file).toBe("osascript");
		expect(calls[0].args).toEqual(["-", "start", "--sandbox", "api", "--prompt", 'say "hi"', "-y"]);
		expect(calls[0].input).toContain('tell application id "com.docker.narwhal" to run command argv');
		expect(calls[0].input).not.toContain("say");
	});

	it("returns what Narwhal answered, without the trailing newline", async () => {
		const { exec } = fakeExec({ stdout: "session-42\n" });

		expect(await new NarwhalClient(exec).run(["start", "--sandbox", "api"])).toBe("session-42");
	});

	it("throws the parsed error when osascript fails", async () => {
		const { exec } = fakeExec({ code: 1, stderr: "1:2: execution error: Narwhal got an error: The session wasn't started. (-128)" });

		await expect(new NarwhalClient(exec).run(["start", "--sandbox", "api"])).rejects.toEqual(
			new NarwhalError("declined", "The session wasn't started.")
		);
	});
});

describe("NarwhalClient.snapshot", () => {
	it("reports Narwhal not running from the script's sentinel", async () => {
		const { exec, calls } = fakeExec({ stdout: "narwhal-not-running\n" });

		expect(await new NarwhalClient(exec).snapshot()).toEqual({ narwhal: "not-running" });
		expect(calls[0].input).toContain('if application id "com.docker.narwhal" is running then');
		expect(calls[0].args).toEqual(["-"]);
	});

	it("lists the sandboxes when Narwhal is running", async () => {
		const { exec } = fakeExec({ stdout: "api\tClaude Code\trunning\tprompt\n" });

		expect(await new NarwhalClient(exec).snapshot()).toEqual({
			narwhal: "running",
			sandboxes: [{ name: "api", agent: "Claude Code", status: "running", takesPrompt: true }]
		});
	});

	it("reports the error when the script fails", async () => {
		const { exec } = fakeExec({ code: 1, stderr: '1:2: execution error: Can’t get application id "com.docker.narwhal". (-2700)' });

		expect(await new NarwhalClient(exec).snapshot()).toEqual({ narwhal: "unavailable", message: "Narwhal isn't installed." });
	});
});

describe("NarwhalClient.activate", () => {
	it("opens Narwhal by bundle id", async () => {
		const { exec, calls } = fakeExec({});

		await new NarwhalClient(exec).activate();

		expect(calls[0]).toMatchObject({ file: "open", args: ["-b", "com.docker.narwhal"] });
	});

	it("says Narwhal isn't installed when open can't find it", async () => {
		const { exec } = fakeExec({ code: 1, stderr: "Unable to find application with identifier com.docker.narwhal" });

		await expect(new NarwhalClient(exec).activate()).rejects.toEqual(new NarwhalError("unavailable", "Narwhal isn't installed."));
	});
});
