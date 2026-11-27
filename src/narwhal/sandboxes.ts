export type SandboxInfo = {
	name: string;
	agent: string;
	status: string;
	takesPrompt: boolean;
};

export type Snapshot =
	| { narwhal: "running"; sandboxes: SandboxInfo[] }
	| { narwhal: "not-running" }
	| { narwhal: "unavailable"; message: string };

export function parseSandboxLines(text: string): SandboxInfo[] {
	return text.split("\n").flatMap((line) => {
		const fields = line.split("\t");
		if (fields.length !== 4) {
			return [];
		}
		const [name, agent, status, prompt] = fields;
		return [{ name, agent, status, takesPrompt: prompt === "prompt" }];
	});
}
