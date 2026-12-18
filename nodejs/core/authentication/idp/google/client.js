import IdpClient from "#bzd/nodejs/core/authentication/idp/client.js";
import icon from "./icon.svg?url";

export default class GoogleClient extends IdpClient {
	constructor() {
		super({
			type: "google",
			label: "Google",
			icon: icon,
		});
	}
}
