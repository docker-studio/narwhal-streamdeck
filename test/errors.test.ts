import { describe, expect, it } from "vitest";

import { NarwhalError, parseOsascriptError } from "../src/narwhal/errors";

describe("parseOsascriptError", () => {
	it("reads a cancelled start as declined", () => {
		const error = parseOsascriptError("115:180: execution error: Narwhal got an error: The session wasn't started. (-128)\n");

		expect(error).toEqual(new NarwhalError("declined", "The session wasn't started."));
	});

	it("keeps Narwhal's message for other script errors", () => {
		const error = parseOsascriptError("115:180: execution error: Narwhal got an error: There's no sandbox named api on this Mac. (-1)\n");

		expect(error).toEqual(new NarwhalError("failed", "There's no sandbox named api on this Mac."));
	});

	it("says Narwhal isn't installed when the app can't be found", () => {
		const error = parseOsascriptError('49:85: execution error: Can’t get application id "com.docker.narwhal". (-2700)\n');

		expect(error).toEqual(new NarwhalError("unavailable", "Narwhal isn't installed."));
	});

	it("says Narwhal needs updating when it has no run command", () => {
		const error = parseOsascriptError("70:73: syntax error: Expected end of line but found identifier. (-2741)\n");

		expect(error).toEqual(
			new NarwhalError("unavailable", "This version of Narwhal can't be driven from Stream Deck. Update Narwhal.")
		);
	});

	it("says Narwhal needs updating when it doesn't understand run command", () => {
		const error = parseOsascriptError("125:146: execution error: Narwhal got an error: Can’t continue command. (-1708)\n");

		expect(error).toEqual(
			new NarwhalError("unavailable", "This version of Narwhal can't be driven from Stream Deck. Update Narwhal.")
		);
	});

	it("says Narwhal needs updating when it doesn't know the command", () => {
		const error = parseOsascriptError(
			"63:79: execution error: Narwhal got an error: Unknown command projects\nusage: narwhal new [--prompt TEXT] [--sandbox NAME] [--file PATH ...]\n       narwhal sandboxes (-1)\n"
		);

		expect(error).toEqual(
			new NarwhalError("unavailable", "This version of Narwhal can't be driven from Stream Deck. Update Narwhal.")
		);
	});

	it("falls back to the raw text when there is no error number", () => {
		const error = parseOsascriptError("something odd\n");

		expect(error).toEqual(new NarwhalError("failed", "something odd"));
	});

	it("says osascript failed when there is no text at all", () => {
		expect(parseOsascriptError("")).toEqual(new NarwhalError("failed", "osascript failed."));
	});
});
