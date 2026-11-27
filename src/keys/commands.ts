export type Command = { words: string[] } | { problem: string };

export type NewSessionSettings = { prompt?: string; sandbox?: string };
export type SearchSettings = { query?: string };
export type SandboxSettings = { sandbox?: string };
export type CannedPromptSettings = { sandbox?: string; prompt?: string; folder?: string; ask?: boolean };

const chooseSandbox = { problem: "Choose a sandbox for this key." };

function filled(value: string | undefined): string | undefined {
	return value?.trim() ? value.trim() : undefined;
}

function option(flag: string, value: string | undefined): string[] {
	return value === undefined ? [] : [flag, value];
}

export function newSessionCommand(settings: NewSessionSettings): Command {
	return { words: ["new", ...option("--prompt", filled(settings.prompt)), ...option("--sandbox", filled(settings.sandbox))] };
}

export function searchCommand(settings: SearchSettings): Command {
	const query = filled(settings.query);
	return { words: query === undefined ? ["search"] : ["search", query] };
}

export function sandboxCommand(settings: SandboxSettings): Command {
	const sandbox = filled(settings.sandbox);
	return sandbox === undefined ? chooseSandbox : { words: ["open", "--sandbox", sandbox] };
}

export function cannedPromptCommand(settings: CannedPromptSettings, home: string): Command {
	const sandbox = filled(settings.sandbox);
	const prompt = filled(settings.prompt);
	if (sandbox === undefined) {
		return chooseSandbox;
	}
	if (prompt === undefined) {
		return { problem: "Write the prompt this key sends." };
	}
	let folder = filled(settings.folder);
	if (folder?.startsWith("~/")) {
		folder = home + folder.slice(1);
	}
	// Narwhal reads a relative folder against `in directory`, which a key has none of.
	if (folder !== undefined && !folder.startsWith("/")) {
		return { problem: "The folder must be a full path, such as ~/src/api." };
	}
	return {
		words: [
			"start",
			"--sandbox",
			sandbox,
			"--prompt",
			prompt,
			...option("--folder", folder),
			...(settings.ask ? [] : ["-y"])
		]
	};
}
