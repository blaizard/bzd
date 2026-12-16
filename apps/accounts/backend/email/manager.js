import configWelcome from "#bzd/apps/accounts/backend/email/welcome/welcome.js";

export default class EmailsManager {
	constructor(mail) {
		this.mail = mail;
	}

	async sendWelcome(email, attributes) {
		await this.mail.send(email, "Welcome", configWelcome(attributes));
	}
}
