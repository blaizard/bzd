import ExceptionFactory from "#bzd/nodejs/core/exception.js";
import MockServerContext from "#bzd/nodejs/core/http/mock/server_context.js";
import StubAuthentication from "#bzd/nodejs/core/authentication/idp/stub/authentication.js";

const Exception = ExceptionFactory("test", "stub");

describe("StubAuthentication", () => {
	const makeRoutes = () => {
		const routes = {};
		const authenticated = [];
		const authentication = new StubAuthentication({
			email: "stub@example.com",
			onAuthenticated: async (context, email, query) => {
				authenticated.push({ email: email, query: query });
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

	it("requires an email", async () => {
		await Exception.assertThrowsWithMatch(() => {
			new StubAuthentication({ onAuthenticated: () => {} });
		}, "email is not configured");
	});

	it("requires an authentication callback", async () => {
		await Exception.assertThrowsWithMatch(() => {
			new StubAuthentication({ email: "stub@example.com" });
		}, "onAuthenticated callback must be set");
	});

	it("logs in with the configured email and query", async () => {
		const { routes, authenticated } = makeRoutes();
		const context = MockServerContext.make({ query: { application: "app-1" } });
		await routes["get /auth/stub/login"].call(context);
		Exception.assertEqual(authenticated.length, 1);
		Exception.assertEqual(authenticated[0].email, "stub@example.com");
		Exception.assertEqual(authenticated[0].query, { application: "app-1" });
		Exception.assertEqual(context.response.redirect, "https://accounts.example/done");
	});
});
