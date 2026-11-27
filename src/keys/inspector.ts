import type { SandboxInfo } from "../narwhal/sandboxes";

export type InspectorItem = { value: string; label: string; disabled?: boolean };

export function sandboxItems(
	result: { sandboxes: SandboxInfo[] } | { problem: string },
	current: string | undefined,
	allowNone: boolean
): InspectorItem[] {
	const items: InspectorItem[] = allowNone ? [{ value: "", label: "None" }] : [];
	if ("problem" in result) {
		if (current) {
			items.push({ value: current, label: current });
		}
		items.push({ value: "", label: result.problem, disabled: true });
		return items;
	}
	if (current && !result.sandboxes.some((sandbox) => sandbox.name === current)) {
		items.push({ value: current, label: `${current} · not found` });
	}
	for (const sandbox of result.sandboxes) {
		items.push({ value: sandbox.name, label: `${sandbox.name} · ${sandbox.agent} · ${sandbox.status}` });
	}
	return items;
}
