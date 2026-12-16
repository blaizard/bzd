import IdpClient from "#bzd/nodejs/core/authentication/idp/client.js";
import icon from "./icon.svg?url";

export default class StubClient extends IdpClient {
	constructor() {
		super({
			type: "stub",
			label: "Stub",
			icon: icon,
		});
	}
}
