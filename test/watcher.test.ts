import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { Snapshot } from "../src/narwhal/sandboxes";
import { SandboxWatcher } from "../src/narwhal/watcher";

const running: Snapshot = { narwhal: "running", sandboxes: [] };
const off: Snapshot = { narwhal: "not-running" };

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe("SandboxWatcher", () => {
	it("fetches as soon as the first key watches, and tells it", async () => {
		const fetch = vi.fn(async () => running);
		const watcher = new SandboxWatcher(fetch, 5_000);
		const seen: Snapshot[] = [];

		watcher.watch((snapshot) => seen.push(snapshot));
		await vi.advanceTimersByTimeAsync(0);

		expect(fetch).toHaveBeenCalledTimes(1);
		expect(seen).toEqual([running]);
	});

	it("polls on the interval while anyone watches", async () => {
		const fetch = vi.fn(async () => running);
		const watcher = new SandboxWatcher(fetch, 5_000);

		watcher.watch(() => {});
		await vi.advanceTimersByTimeAsync(10_000);

		expect(fetch).toHaveBeenCalledTimes(3);
	});

	it("stops polling when the last key stops watching", async () => {
		const fetch = vi.fn(async () => running);
		const watcher = new SandboxWatcher(fetch, 5_000);

		const first = watcher.watch(() => {});
		const second = watcher.watch(() => {});
		await vi.advanceTimersByTimeAsync(0);
		first();
		await vi.advanceTimersByTimeAsync(5_000);
		second();
		await vi.advanceTimersByTimeAsync(20_000);

		expect(fetch).toHaveBeenCalledTimes(2);
	});

	it("gives a later key the latest snapshot at once", async () => {
		const watcher = new SandboxWatcher(async () => running, 5_000);
		watcher.watch(() => {});
		await vi.advanceTimersByTimeAsync(0);
		const seen: Snapshot[] = [];

		watcher.watch((snapshot) => seen.push(snapshot));

		expect(seen).toEqual([running]);
	});

	it("doesn't start a fetch while one is still running", async () => {
		let finish: (snapshot: Snapshot) => void = () => {};
		const fetch = vi.fn(() => new Promise<Snapshot>((resolve) => (finish = resolve)));
		const watcher = new SandboxWatcher(fetch, 5_000);

		watcher.watch(() => {});
		await vi.advanceTimersByTimeAsync(15_000);
		expect(fetch).toHaveBeenCalledTimes(1);

		finish(off);
		await vi.advanceTimersByTimeAsync(5_000);
		expect(fetch).toHaveBeenCalledTimes(2);
	});

	it("fetches now on refresh and tells every key", async () => {
		const fetch = vi.fn<() => Promise<Snapshot>>().mockResolvedValueOnce(off).mockResolvedValue(running);
		const watcher = new SandboxWatcher(fetch, 5_000);
		const seen: Snapshot[] = [];
		watcher.watch((snapshot) => seen.push(snapshot));
		await vi.advanceTimersByTimeAsync(0);

		await watcher.refresh();

		expect(seen).toEqual([off, running]);
	});
});
