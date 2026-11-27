export type NarwhalErrorKind = "declined" | "unavailable" | "failed";

export class NarwhalError extends Error {
	constructor(
		readonly kind: NarwhalErrorKind,
		message: string
	) {
		super(message);
		this.name = "NarwhalError";
	}
}

const notInstalledNumbers = new Set([-10814, -1728, -2700]);
// Without Narwhal's dictionary, `run command` either doesn't compile or compiles as AppleScript's own `run`.
const tooOldNumbers = new Set([-2740, -2741, -1708]);

export function parseOsascriptError(stderr: string): NarwhalError {
	const text = stderr.trim();
	if (text === "") {
		return new NarwhalError("failed", "osascript failed.");
	}
	const number = Number(/\((-?\d+)\)$/.exec(text)?.[1]);
	const message = text
		.replace(/^.*?(execution|syntax) error: /, "")
		.replace(/^\d+:\d+: /, "")
		.replace(/^Narwhal got an error: /, "")
		.replace(/ \(-?\d+\)$/, "");

	if (number === -128) {
		return new NarwhalError("declined", message);
	}
	if (notInstalledNumbers.has(number) || /Can.t get application/.test(message)) {
		return new NarwhalError("unavailable", "Narwhal isn't installed.");
	}
	// A Narwhal from before a command was added answers with its usage.
	if (tooOldNumbers.has(number) || message.startsWith("Unknown command ")) {
		return new NarwhalError("unavailable", "This version of Narwhal can't be driven from Stream Deck. Update Narwhal.");
	}
	return new NarwhalError("failed", message);
}
