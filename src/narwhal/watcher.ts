import type { Snapshot } from "./sandboxes";

export type SnapshotListener = (snapshot: Snapshot) => void;

export class SandboxWatcher {
	private readonly listeners = new Set<SnapshotListener>();
	private timer: ReturnType<typeof setInterval> | undefined;
	private inFlight: Promise<void> | undefined;
	private latest: Snapshot | undefined;

	constructor(
		private readonly fetch: () => Promise<Snapshot>,
		private readonly intervalMs: number
	) {}

	watch(listener: SnapshotListener): () => void {
		this.listeners.add(listener);
		if (this.latest) {
			listener(this.latest);
		}
		if (!this.timer) {
			this.timer = setInterval(() => void this.tick(), this.intervalMs);
			void this.tick();
		}
		return () => {
			this.listeners.delete(listener);
			if (this.listeners.size === 0) {
				clearInterval(this.timer);
				this.timer = undefined;
			}
		};
	}

	async refresh(): Promise<void> {
		await this.inFlight;
		await this.tick();
	}

	private tick(): Promise<void> {
		this.inFlight ??= this.fetch()
			.then((snapshot) => {
				this.latest = snapshot;
				for (const listener of this.listeners) {
					listener(snapshot);
				}
			})
			.finally(() => (this.inFlight = undefined));
		return this.inFlight;
	}
}
