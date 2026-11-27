import streamDeck, { type KeyAction, type KeyDownEvent, type SendToPluginEvent, SingletonAction } from "@elgato/streamdeck";
import type { JsonObject, JsonValue } from "@elgato/utils";

import { type Command } from "../keys/commands";
import { projectItems, sandboxItems } from "../keys/inspector";
import type { NarwhalClient } from "../narwhal/client";
import { NarwhalError } from "../narwhal/errors";
import { parseProjectLines } from "../narwhal/projects";
import { parseSandboxLines } from "../narwhal/sandboxes";

/** Runs `work` for a key press: a declined start shows nothing; any other failure shows the alert and is logged. */
export async function press(action: KeyAction<JsonObject>, name: string, work: () => Promise<unknown>, showOk = false): Promise<void> {
	try {
		await work();
		if (showOk) {
			await action.showOk();
		}
	} catch (error) {
		if (error instanceof NarwhalError && error.kind === "declined") {
			streamDeck.logger.info(`${name}: declined in Narwhal`);
			return;
		}
		streamDeck.logger.error(`${name}: ${error instanceof Error ? error.message : String(error)}`);
		await action.showAlert();
	}
}

/** Answers a settings panel's `sdpi-select datasource="sandboxes"`. */
export async function answerSandboxList(
	ev: SendToPluginEvent<JsonValue, { sandbox?: string }>,
	client: NarwhalClient,
	allowNone: boolean
): Promise<void> {
	const payload = ev.payload;
	if (typeof payload !== "object" || payload === null || Array.isArray(payload) || payload.event !== "sandboxes") {
		return;
	}
	let result: Parameters<typeof sandboxItems>[0];
	try {
		result = { sandboxes: parseSandboxLines(await client.run(["sandboxes"])) };
	} catch (error) {
		result = { problem: error instanceof Error ? error.message : String(error) };
	}
	const settings = await ev.action.getSettings();
	await streamDeck.ui.sendToPropertyInspector({ event: "sandboxes", items: sandboxItems(result, settings.sandbox, allowNone) });
}

/** Answers a settings panel's `sdpi-select datasource="projects"`. */
export async function answerProjectList(ev: SendToPluginEvent<JsonValue, { project?: string }>, client: NarwhalClient): Promise<void> {
	const payload = ev.payload;
	if (typeof payload !== "object" || payload === null || Array.isArray(payload) || payload.event !== "projects") {
		return;
	}
	let result: Parameters<typeof projectItems>[0];
	try {
		result = { projects: parseProjectLines(await client.run(["projects"])) };
	} catch (error) {
		result = { problem: error instanceof Error ? error.message : String(error) };
	}
	const settings = await ev.action.getSettings();
	await streamDeck.ui.sendToPropertyInspector({ event: "projects", items: projectItems(result, settings.project) });
}

/** A key that sends one command built from its settings. */
export abstract class CommandAction<T extends JsonObject> extends SingletonAction<T> {
	protected abstract readonly name: string;
	protected readonly showOkOnSuccess: boolean = false;

	constructor(protected readonly client: NarwhalClient) {
		super();
	}

	protected abstract command(settings: T): Command;

	override async onKeyDown(ev: KeyDownEvent<T>): Promise<void> {
		const command = this.command(ev.payload.settings);
		if ("problem" in command) {
			streamDeck.logger.warn(`${this.name}: ${command.problem}`);
			await ev.action.showAlert();
			return;
		}
		await press(ev.action, this.name, () => this.client.run(command.words), this.showOkOnSuccess);
	}
}
