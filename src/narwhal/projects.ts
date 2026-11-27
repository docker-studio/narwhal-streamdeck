export type ProjectInfo = {
	name: string;
	sandbox: string;
	/** Its working folder; empty when Narwhal doesn't know its sandbox's workspace. */
	folder: string;
};

export function parseProjectLines(text: string): ProjectInfo[] {
	return text.split("\n").flatMap((line) => {
		const fields = line.split("\t");
		if (fields.length !== 3) {
			return [];
		}
		const [name, sandbox, folder] = fields;
		return [{ name, sandbox, folder }];
	});
}
