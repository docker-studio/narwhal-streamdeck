import { spawn } from "node:child_process";

export type ExecResult = { code: number; stdout: string; stderr: string };

export type Exec = (file: string, args: string[], input: string, timeoutMs: number) => Promise<ExecResult>;

export const exec: Exec = (file, args, input, timeoutMs) =>
	new Promise((resolve) => {
		const child = spawn(file, args, { timeout: timeoutMs });
		let stdout = "";
		let stderr = "";
		child.stdout.setEncoding("utf8").on("data", (chunk: string) => (stdout += chunk));
		child.stderr.setEncoding("utf8").on("data", (chunk: string) => (stderr += chunk));
		child.on("error", (error) => resolve({ code: -1, stdout, stderr: stderr || error.message }));
		child.on("close", (code, signal) =>
			resolve({ code: code ?? -1, stdout, stderr: signal ? stderr || `${file} was stopped (${signal}).` : stderr })
		);
		child.stdin.end(input);
	});
