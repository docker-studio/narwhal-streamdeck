import { describe, expect, it } from "vitest";

import { parseProjectLines } from "../src/narwhal/projects";

describe("parseProjectLines", () => {
	it("reads one project per tab-separated line", () => {
		const text = "Billing\tapi\t/Users/me/src/billing\nSite\tweb\t";

		expect(parseProjectLines(text)).toEqual([
			{ name: "Billing", sandbox: "api", folder: "/Users/me/src/billing" },
			{ name: "Site", sandbox: "web", folder: "" }
		]);
	});

	it("reads blank output as no projects", () => {
		expect(parseProjectLines("")).toEqual([]);
	});

	it("skips lines that aren't project lines", () => {
		expect(parseProjectLines("hello\nBilling\tapi\t")).toEqual([{ name: "Billing", sandbox: "api", folder: "" }]);
	});
});
