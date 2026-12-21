import assert from "node:assert";
import { describe, it } from "node:test";
import LoginRequest from "../../../../src/components/auth/LoginRequest.ts";
import BadRequestException from "../../../../src/middleware/BadRequestException.ts";

const BASE = "ikenley.com";

const rejects = (r: unknown, baseDomain: string | null = BASE) =>
	assert.throws(
		() => new LoginRequest({ r } as { r: string }, baseDomain),
		(e: unknown) => e instanceof BadRequestException && e.status === 400,
	);

describe("LoginRequest", () => {
	for (const r of [
		"/",
		"/ai",
		"/review/abc?x=1#top",
		"https://review.ikenley.com/review/abc",
		"https://ikenley.com/",
	]) {
		it(`accepts ${r}`, () => {
			assert.strictEqual(new LoginRequest({ r }, BASE).redirectUrl, r);
		});
	}

	it("accepts a local path without a base domain (local dev)", () => {
		assert.strictEqual(new LoginRequest({ r: "/ai" }, null).redirectUrl, "/ai");
	});

	for (const r of [
		// Lookalike and foreign hosts
		"https://evilikenley.com/",
		"https://ikenley.com.evil.com/",
		"https://ikenley.com@evil.com/",
		"http://review.ikenley.com/",
		// Protocol-relative and backslash tricks that browsers resolve off-site
		"//evil.com",
		"/\\evil.com",
		"/\t/evil.com",
		"/\n/evil.com",
		// Other schemes and junk
		"javascript:alert(1)",
		"data:text/html,hi",
		"evil.com",
		"",
	]) {
		it(`rejects ${JSON.stringify(r)}`, () => rejects(r));
	}

	it("rejects a missing r", () => rejects(undefined));
	it("rejects a non-string r (e.g. ?r=a&r=b)", () => rejects(["/a", "/b"]));
	it("rejects absolute URLs without a base domain", () =>
		rejects("https://review.ikenley.com/", null));

	describe("local dev (allowLocalhost)", () => {
		const local = (r: string) =>
			new LoginRequest({ r }, null, { allowLocalhost: true }).redirectUrl;

		for (const r of [
			"http://localhost:3000/",
			"http://localhost:5173/review/abc",
			"https://localhost/",
			"http://127.0.0.1:8087/ai",
			"http://[::1]:3000/",
		]) {
			it(`accepts ${r}`, () => assert.strictEqual(local(r), r));
		}

		it("still accepts base-domain URLs", () => {
			const r = "https://review.ikenley.com/";
			assert.strictEqual(
				new LoginRequest({ r }, BASE, { allowLocalhost: true }).redirectUrl,
				r,
			);
		});

		for (const r of [
			"http://localhost.evil.com/",
			"http://localhost@evil.com/",
			"http://evil.com/?localhost",
			"ftp://localhost/",
			"//localhost:3000/",
		]) {
			it(`rejects ${r}`, () =>
				assert.throws(
					() => local(r),
					(e: unknown) => e instanceof BadRequestException,
				));
		}

		it("rejects localhost when not enabled (deployed)", () =>
			rejects("http://localhost:3000/"));
	});
});
