import ExceptionFactory from "#bzd/nodejs/core/exception.js";
import MockServerContext from "#bzd/nodejs/core/http/mock/server_context.js";
import StubAuthentication from "#bzd/nodejs/core/authentication/idp/stub/authentication.js";

const Exception = ExceptionFactory("test", "stub");

describe("StubAuthentication", () => {
	const makeRoutes = () => {
		const routes = {};
		const authenticated = [];
		const authentication = new StubAuthentication({
			subject: "stub-subject",
			email: "stub@example.com",
			onAuthenticated: async (context, identity, query) => {
				authenticated.push({ identity: identity, query: query });
				return "https://accounts.example/done";
			},
		});
		authentication.installRest({
			handle: (method, path, handler) => {
				routes[method + " " + path] = handler;
			},
		});
		return { routes: routes, authenticated: authenticated };
	};

	it("requires a subject", async () => {
		await Exception.assertThrowsWithMatch(() => {
			new StubAuthentication({ onAuthenticated: () => {} });
		}, "subject");
	});

	it("requires an authentication callback", async () => {
		await Exception.assertThrowsWithMatch(() => {
			new StubAuthentication({ subject: "stub-subject" });
		}, "onAuthenticated");
	});

	it("logs in with the configured identity and query", async () => {
		const { routes, authenticated } = makeRoutes();
		const context = MockServerContext.make({ query: { application: "app-1" } });
		await routes["get /auth/stub/login"].call(context);
		Exception.assertEqual(authenticated.length, 1);
		Exception.assertEqual(authenticated[0].identity, {
			provider: "stub",
			issuer: "stub",
			subject: "stub-subject",
			email: "stub@example.com",
		});
		Exception.assertEqual(authenticated[0].query, { application: "app-1" });
		Exception.assertEqual(context.response.redirect, "https://accounts.example/done");
	});
});
