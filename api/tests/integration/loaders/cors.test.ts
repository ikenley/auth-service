import assert from "node:assert";
import { after, before, describe, it } from "node:test";
import express from "express";
import request from "supertest";
import { getConfigOptions } from "../../../src/config/index.ts";
import loaders from "../../../src/loaders/index.ts";

describe("CORS", () => {
	const previous = process.env.BASE_DOMAIN;
	let app: express.Application;
	let statusPath: string;

	before(async () => {
		process.env.BASE_DOMAIN = "ikenley.com";
		statusPath = `${getConfigOptions().api.prefix}/status`;
		app = express();
		await loaders({ expressApp: app });
	});

	after(() => {
		if (previous === undefined) {
			delete process.env.BASE_DOMAIN;
		} else {
			process.env.BASE_DOMAIN = previous;
		}
	});

	const allowOrigin = async (origin: string) => {
		const response = await request(app).get(statusPath).set("Origin", origin);
		return response.headers["access-control-allow-origin"];
	};

	it("allows credentialed requests from a subdomain", async () => {
		const response = await request(app)
			.get(statusPath)
			.set("Origin", "https://review.ikenley.com");
		assert.strictEqual(
			response.headers["access-control-allow-origin"],
			"https://review.ikenley.com",
		);
		assert.strictEqual(
			response.headers["access-control-allow-credentials"],
			"true",
		);
	});

	it("allows the base domain itself", async () => {
		assert.strictEqual(
			await allowOrigin("https://ikenley.com"),
			"https://ikenley.com",
		);
	});

	for (const origin of [
		"https://evilikenley.com",
		"https://ikenley.com.evil.com",
		"http://review.ikenley.com",
		"null",
	]) {
		it(`sends no CORS grant to ${origin}`, async () => {
			assert.strictEqual(await allowOrigin(origin), undefined);
		});
	}
});
