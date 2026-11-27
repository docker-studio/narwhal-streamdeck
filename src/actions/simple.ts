import { action, type KeyDownEvent, type SendToPluginEvent, SingletonAction } from "@elgato/streamdeck";
import type { JsonValue } from "@elgato/utils";
import { homedir } from "node:os";

import {
	cannedPromptCommand,
	type CannedPromptSettings,
	type Command,
	newSessionCommand,
	type NewSessionSettings,
	searchCommand,
	type SearchSettings
} from "../keys/commands";
import type { NarwhalClient } from "../narwhal/client";
import { answerSandboxList, CommandAction, press } from "./command-action";

@action({ UUID: "com.docker.narwhal.streamdeck.open" })
export class OpenNarwhal extends SingletonAction {
	constructor(private readonly client: NarwhalClient) {
		super();
	}

	override async onKeyDown(ev: KeyDownEvent): Promise<void> {
		await press(ev.action, "Open Narwhal", () => this.client.activate());
	}
}

@action({ UUID: "com.docker.narwhal.streamdeck.new-session" })
export class NewSession extends CommandAction<NewSessionSettings> {
	protected readonly name = "New Session";

	protected command(settings: NewSessionSettings): Command {
		return newSessionCommand(settings);
	}

	override async onSendToPlugin(ev: SendToPluginEvent<JsonValue, NewSessionSettings>): Promise<void> {
		await answerSandboxList(ev, this.client, true);
	}
}

@action({ UUID: "com.docker.narwhal.streamdeck.search" })
export class Search extends CommandAction<SearchSettings> {
	protected readonly name = "Search";

	protected command(settings: SearchSettings): Command {
		return searchCommand(settings);
	}
}

@action({ UUID: "com.docker.narwhal.streamdeck.canned-prompt" })
export class CannedPrompt extends CommandAction<CannedPromptSettings> {
	protected readonly name = "Canned Prompt";
	protected override readonly showOkOnSuccess = true;

	protected command(settings: CannedPromptSettings): Command {
		return cannedPromptCommand(settings, homedir());
	}

	override async onSendToPlugin(ev: SendToPluginEvent<JsonValue, CannedPromptSettings>): Promise<void> {
		await answerSandboxList(ev, this.client, false);
	}
}

@action({ UUID: "com.docker.narwhal.streamdeck.artifacts" })
export class Artifacts extends CommandAction<Record<string, never>> {
	protected readonly name = "Artifacts";

	protected command(): Command {
		return { words: ["artifacts"] };
	}
}

@action({ UUID: "com.docker.narwhal.streamdeck.quick-panel" })
export class QuickPanel extends CommandAction<Record<string, never>> {
	protected readonly name = "Quick Panel";

	protected command(): Command {
		return { words: ["quick-panel"] };
	}
}
