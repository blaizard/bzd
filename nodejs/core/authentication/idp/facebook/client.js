import IdpClient from "#bzd/nodejs/core/authentication/idp/client.js";
import icon from "./icon.svg?url";

export default class FacebookClient extends IdpClient {
	constructor() {
		super({
			type: "facebook",
			label: "Facebook",
			icon: icon,
		});
	}
}
