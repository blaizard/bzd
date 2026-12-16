import IdpClient from "#bzd/nodejs/core/authentication/idp/client.js";
import icon from "./icon.svg?url";

export default class OidcClient extends IdpClient {
	constructor() {
		super({
			type: "oidc",
			label: "OIDC",
			icon: icon,
		});
	}
}
