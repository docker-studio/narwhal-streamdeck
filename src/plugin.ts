import streamDeck from "@elgato/streamdeck";

import { Sandbox } from "./actions/sandbox";
import { Artifacts, CannedPrompt, NewSession, OpenNarwhal, OpenProject, QuickPanel, Search } from "./actions/simple";
import { NarwhalClient } from "./narwhal/client";
import { SandboxWatcher } from "./narwhal/watcher";

const client = new NarwhalClient();
const watcher = new SandboxWatcher(() => client.snapshot(), 5_000);

streamDeck.actions.registerAction(new OpenNarwhal(client));
streamDeck.actions.registerAction(new NewSession(client));
streamDeck.actions.registerAction(new Search(client));
streamDeck.actions.registerAction(new CannedPrompt(client));
streamDeck.actions.registerAction(new Sandbox(client, watcher));
streamDeck.actions.registerAction(new OpenProject(client));
streamDeck.actions.registerAction(new Artifacts(client));
streamDeck.actions.registerAction(new QuickPanel(client));

streamDeck.connect();
