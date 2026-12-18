import ValidationSchema from "#bzd/nodejs/core/validation_schema.js";

const optionsSchema = new ValidationSchema({
	type: "object",
	properties: {
		type: { type: "string", minLength: 1 },
		label: { type: "string", minLength: 1 },
		icon: { type: ["string", "null"] },
	},
	required: ["type", "label"],
	additionalProperties: false,
});

export default class IdpClient {
	constructor(options) {
		optionsSchema.validate(options);
		this.type = options.type;
		this.label = options.label;
		this.icon = options.icon ?? null;
	}

	getLoginUrl() {
		return "/api/v1/auth/" + encodeURIComponent(this.type) + "/login";
	}
}
