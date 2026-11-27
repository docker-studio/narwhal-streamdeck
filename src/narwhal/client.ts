import { NarwhalError, parseOsascriptError } from "./errors";
import { exec as realExec, type Exec } from "./osascript";
import { parseSandboxLines, type Snapshot } from "./sandboxes";

export const bundleId = "com.docker.narwhal";

const notRunning = "narwhal-not-running";

// Words reach Narwhal as `argv`, never as script text, so a prompt can't change what the script does.
const commandScript = `on run argv
	with timeout of 600 seconds
		tell application id "${bundleId}" to run command argv
	end timeout
end run
`;

const snapshotScript = `on run argv
	if application id "${bundleId}" is running then
		tell application id "${bundleId}" to return run command {"sandboxes"}
	end if
	return "${notRunning}"
end run
`;

export class NarwhalClient {
	constructor(private readonly exec: Exec = realExec) {}

	async run(words: string[]): Promise<string> {
		const result = await this.exec("osascript", ["-", ...words], commandScript, 610_000);
		if (result.code !== 0) {
			throw parseOsascriptError(result.stderr);
		}
		return result.stdout.replace(/\n$/, "");
	}

	async snapshot(): Promise<Snapshot> {
		const result = await this.exec("osascript", ["-"], snapshotScript, 20_000);
		if (result.code !== 0) {
			return { narwhal: "unavailable", message: parseOsascriptError(result.stderr).message };
		}
		if (result.stdout.trim() === notRunning) {
			return { narwhal: "not-running" };
		}
		return { narwhal: "running", sandboxes: parseSandboxLines(result.stdout) };
	}

	async activate(): Promise<void> {
		const result = await this.exec("open", ["-b", bundleId], "", 20_000);
		if (result.code !== 0) {
			throw new NarwhalError("unavailable", "Narwhal isn't installed.");
		}
	}
}
