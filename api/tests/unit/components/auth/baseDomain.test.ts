import assert from "node:assert";
import { describe, it } from "node:test";
import {
	isBaseDomainHost,
	isBaseDomainUrl,
} from "../../../../src/components/auth/baseDomain.ts";

const BASE = "ikenley.com";

describe("isBaseDomainHost", () => {
	for (const host of [
		"ikenley.com",
		"auth.ikenley.com",
		"a.b.ikenley.com",
		"AUTH.IKENLEY.COM",
		"ikenley.com.",
	]) {
		it(`allows ${host}`, () => {
			assert.strictEqual(isBaseDomainHost(host, BASE), true);
		});
	}
	for (const host of [
		"evilikenley.com",
		"ikenley.com.evil.com",
		"ikenley.co",
		"com",
		"",
	]) {
		it(`rejects ${JSON.stringify(host)}`, () => {
			assert.strictEqual(isBaseDomainHost(host, BASE), false);
		});
	}
});

describe("isBaseDomainUrl", () => {
	for (const url of [
		"https://ikenley.com",
		"https://review.ikenley.com/review/abc?x=1",
		"https://ai.ikenley.com:8443/ai",
	]) {
		it(`allows ${url}`, () => {
			assert.strictEqual(isBaseDomainUrl(url, BASE), true);
		});
	}
	for (const url of [
		"https://evilikenley.com",
		"https://ikenley.com.evil.com/",
		"https://ikenley.com@evil.com/",
		"https://evil.com/#.ikenley.com",
		"https://evil.com/?r=https://ikenley.com",
		"http://review.ikenley.com/",
		"javascript:alert(1)//ikenley.com",
		"//review.ikenley.com/",
		"not a url",
	]) {
		it(`rejects ${url}`, () => {
			assert.strictEqual(isBaseDomainUrl(url, BASE), false);
		});
	}
});
