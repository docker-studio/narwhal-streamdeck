import streamDeck, {
	action,
	type DidReceiveSettingsEvent,
	type KeyAction,
	type KeyDownEvent,
	type SendToPluginEvent,
	SingletonAction,
	type WillAppearEvent,
	type WillDisappearEvent
} from "@elgato/streamdeck";
import type { JsonValue } from "@elgato/utils";

import { sandboxCommand, type SandboxSettings } from "../keys/commands";
import { sandboxKeyImage, sandboxKeyState } from "../keys/sandbox-key";
import type { NarwhalClient } from "../narwhal/client";
import type { Snapshot } from "../narwhal/sandboxes";
import type { SandboxWatcher } from "../narwhal/watcher";
import { answerSandboxList, press } from "./command-action";

type Shown = { action: KeyAction<SandboxSettings>; name: string | undefined; snapshot?: Snapshot; stop: () => void };

@action({ UUID: "com.docker.narwhal.streamdeck.sandbox" })
export class Sandbox extends SingletonAction<SandboxSettings> {
	private readonly shown = new Map<string, Shown>();

	constructor(
		private readonly client: NarwhalClient,
		private readonly watcher: SandboxWatcher
	) {
		super();
	}

	override onWillAppear(ev: WillAppearEvent<SandboxSettings>): void {
		if (!ev.action.isKey()) {
			return;
		}
		const shown: Shown = { action: ev.action, name: ev.payload.settings.sandbox, stop: () => {} };
		this.shown.set(ev.action.id, shown);
		void this.render(shown);
		shown.stop = this.watcher.watch((snapshot) => {
			shown.snapshot = snapshot;
			void this.render(shown);
		});
	}

	override onWillDisappear(ev: WillDisappearEvent<SandboxSettings>): void {
		this.shown.get(ev.action.id)?.stop();
		this.shown.delete(ev.action.id);
	}

	override async onDidReceiveSettings(ev: DidReceiveSettingsEvent<SandboxSettings>): Promise<void> {
		const shown = this.shown.get(ev.action.id);
		if (shown) {
			shown.name = ev.payload.settings.sandbox;
			await this.render(shown);
		}
	}

	override async onKeyDown(ev: KeyDownEvent<SandboxSettings>): Promise<void> {
		const command = sandboxCommand(ev.payload.settings);
		if ("problem" in command) {
			streamDeck.logger.warn(`Sandbox: ${command.problem}`);
			await ev.action.showAlert();
			return;
		}
		await press(ev.action, "Sandbox", () => this.client.run(command.words));
		await this.watcher.refresh();
	}

	override async onSendToPlugin(ev: SendToPluginEvent<JsonValue, SandboxSettings>): Promise<void> {
		await answerSandboxList(ev, this.client, false);
	}

	private async render(shown: Shown): Promise<void> {
		await shown.action.setImage(sandboxKeyImage(sandboxKeyState(shown.snapshot, shown.name)));
		await shown.action.setTitle(shown.name?.trim() ?? "");
	}
}
