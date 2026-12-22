import LogFactory from "#bzd/nodejs/core/log.js";
import ExceptionFactory from "#bzd/nodejs/core/exception.js";
import { PaymentRecurrency } from "#bzd/nodejs/payment/payment.js";

const Log = LogFactory("test", "data");
const Exception = ExceptionFactory("test", "data");

export default class TestData {
	constructor(users, payment) {
		this.users = users;
		this.payment = payment;
		this.adminEmail = "admin@admin.com";
	}

	async install() {
		Log.info("Installing test data...");

		const users = {
			"test-admin": {
				email: this.adminEmail,
				identities: [{ provider: "stub", subject: this.adminEmail }],
				roles: ["user", "admin"],
			},
		};
		for (let i = 0; i < 5; ++i) {
			users["test-dummy-" + i] = {
				email: "dummy-" + i + "@dummy.com",
				roles: ["user"],
			};
		}
		await this.users.applyUsers(users);
	}

	async run() {
		Exception.assert(
			await this.payment.triggerPayment("10001", this.adminEmail, [
				{ uid: 1, application: "screen-recorder", duration: 7 * 24 * 3600 },
			]),
		);
		Exception.assert(
			!(await this.payment.triggerPayment("10001", this.adminEmail, [
				{ uid: 1, application: "screen-recorder", duration: 24 * 3600 },
			])),
			"2 payments with the same id should not be processed.",
		);
		Exception.assertThrows(
			async () =>
				await this.payment.triggerPayment("10002", this.adminEmail, [
					{ uid: 2, application: "unknown", duration: 24 * 3600 },
				]),
			"payment with unknown application should fail.",
		);
		Exception.assert(
			await this.payment.triggerPayment(
				"10002",
				this.adminEmail,
				[{ uid: 1, application: "screen-recorder", duration: 7 * 24 * 3600 }],
				new PaymentRecurrency("abc", Date.now() + 3600 * 1000),
			),
			"Recurring payment",
		);
		Exception.assert(
			await this.payment.triggerPayment("10001", "dummy-1@dummy.com", [
				{ uid: 1, application: "screen-recorder", duration: 7 * 24 * 3600 },
			]),
		);
	}
}
