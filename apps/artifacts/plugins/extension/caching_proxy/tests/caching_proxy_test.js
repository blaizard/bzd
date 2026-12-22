import { createHash } from "crypto";
import Http from "http";

import ExceptionFactory, { ExceptionPrecondition } from "#bzd/nodejs/core/exception.js";
import Plugin from "#bzd/apps/artifacts/plugins/storage/backend.js";
import PluginTester from "#bzd/apps/artifacts/backend/plugin_tester.js";

const Exception = ExceptionFactory("test", "caching-proxy");

describe("CachingProxy", () => {
	let tester;

	afterEach(async () => {
		await tester?.stop();
	});

	it("rejects loopback targets", async () => {
		tester = new PluginTester();
		tester.register("cache", Plugin, {
			storage: {
				type: "memory",
				data: {},
				write: true,
			},
			cachingProxy: {},
		});
		await tester.start();

		const response = await tester.send(
			"cache",
			"get",
			"/@caching-proxy/http/127.0.0.1:8081/",
			{},
			/*throwOnFailure*/ false,
		);
		Exception.assertEqual(response.status, 400);
	});

	it("rejects unix socket targets", async () => {
		tester = new PluginTester();
		tester.register("cache", Plugin, {
			storage: {
				type: "memory",
				data: {},
				write: true,
			},
			cachingProxy: {},
		});
		await tester.start();

		const response = await tester.send(
			"cache",
			"get",
			"/@caching-proxy/unix//var/run/docker.sock",
			{},
			/*throwOnFailure*/ false,
		);
		Exception.assertEqual(response.status, 400);
	});

	it("does not persist metadata for blocked requests", async () => {
		tester = new PluginTester();
		tester.register("cache", Plugin, {
			storage: {
				type: "memory",
				data: {},
				write: true,
			},
			cachingProxy: {},
		});
		await tester.start();

		const response = await tester.send(
			"cache",
			"get",
			"/@caching-proxy/http/127.0.0.1:8081/",
			{},
			/*throwOnFailure*/ false,
		);
		Exception.assertEqual(response.status, 400);

		// Blocked requests must not register phantom metadata entries, otherwise
		// the metadata update process fails while trying to sync them.
		await tester.serviceRun("cache.cache", "cache.update-metadata");

		const storage = tester.plugins["cache"].instance.getStorage();
		Exception.assert(!(await storage.is(["metadata.json"])), "No metadata should be persisted for blocked requests.");
	});

	it("does not reject allow-listed targets", async () => {
		tester = new PluginTester();
		tester.register("cache", Plugin, {
			storage: {
				type: "memory",
				data: {},
				write: true,
			},
			cachingProxy: {
				allowList: ["127.0.0.1:8081"],
			},
		});
		await tester.start();

		// The guard lets the request through; the actual fetch then fails on the
		// network side (nothing listens on the target) but must not be a 400.
		let response = null;
		try {
			response = await tester.send("cache", "get", "/@caching-proxy/http/127.0.0.1:8081/", {}, false);
		} catch (e) {
			Exception.assert(
				!(e instanceof ExceptionPrecondition),
				"The allow-listed target must not be rejected as a precondition: {}",
				e,
			);
		}
		Exception.assert(response === null || response.status !== 400, "The allow-listed target must not return 400.");
	});

	it("replaces a corrupt cached entry", async () => {
		const server = Http.createServer((_, response) => {
			response.writeHead(200, { "Content-Type": "text/plain" });
			response.end("fresh");
		});
		await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
		const port = server.address().port;
		try {
			const url = `http://127.0.0.1:${port}/`;
			const cacheKey = createHash("md5").update(url).digest("hex").slice(0, 32);
			tester = new PluginTester();
			tester.register("cache", Plugin, {
				storage: {
					type: "memory",
					data: {
						[`127.0.0.1-${port}`]: {
							[cacheKey]: "",
						},
					},
					write: true,
				},
				cachingProxy: {
					allowList: [`127.0.0.1:${port}`],
				},
			});
			await tester.start();

			const response = await tester.send("cache", "get", `/@caching-proxy/http/127.0.0.1:${port}/`, {});
			Exception.assertEqual(response.status, 200);
			Exception.assertEqual(response.data, "fresh");
		} finally {
			await new Promise((resolve) => {
				server.close(resolve);
				server.closeAllConnections?.();
			});
		}
	});
});
