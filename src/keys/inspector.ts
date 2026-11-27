import type { ProjectInfo } from "../narwhal/projects";
import type { SandboxInfo } from "../narwhal/sandboxes";
import { projectValue, readProjectValue } from "./commands";

export type InspectorItem = { value: string; label: string; disabled?: boolean };
export type InspectorGroup = { label: string; children: InspectorItem[] };

/** The projects for an `sdpi-select datasource="projects"`, under their sandboxes, in Narwhal's order. */
export function projectItems(
	result: { projects: ProjectInfo[] } | { problem: string },
	current: string | undefined
): (InspectorItem | InspectorGroup)[] {
	const chosen = readProjectValue(current);
	if ("problem" in result) {
		return [...(chosen && current ? [{ value: current, label: chosen.name }] : []), { value: "", label: result.problem, disabled: true }];
	}
	const items: (InspectorItem | InspectorGroup)[] = [];
	if (chosen && current && !result.projects.some((project) => projectValue(project) === current)) {
		items.push({ value: current, label: `${chosen.name} · not found` });
	}
	if (result.projects.length === 0 && items.length === 0) {
		return [{ value: "", label: "Narwhal has no projects", disabled: true }];
	}
	const groups = new Map<string, InspectorItem[]>();
	for (const project of result.projects) {
		const group = groups.get(project.sandbox) ?? [];
		group.push({ value: projectValue(project), label: project.name });
		groups.set(project.sandbox, group);
	}
	for (const sandbox of [...groups.keys()].sort((a, b) => a.localeCompare(b))) {
		items.push({ label: sandbox, children: groups.get(sandbox) ?? [] });
	}
	return items;
}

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
