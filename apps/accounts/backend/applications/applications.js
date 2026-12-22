import ExceptionFactory from "#bzd/nodejs/core/exception.js";
import LogFactory from "#bzd/nodejs/core/log.js";
import Application from "#bzd/apps/accounts/backend/applications/application.js";
import { allScopes } from "#bzd/apps/accounts/backend/users/scopes.js";
import { CollectionPaging } from "#bzd/nodejs/db/utils.js";

const Exception = ExceptionFactory("applications");
const Log = LogFactory("applications");

export default class Applications {
	constructor(applications = {}) {
		this.applications = Object.fromEntries(
			Object.entries(applications).map(([uid, value]) => {
				const scopes = value.scopes || [];
				Exception.assertPreconditionResult(allScopes.checkValid(scopes));
				return [uid, new Application(uid, { redirect: value.redirect, scopes: scopes })];
			}),
		);
	}

	/// Get application data.
	///
	/// \param uid The application UID.
	/// \param allowNull If no match, it will return null. If unset, it will throw.
	///
	/// \return The application.
	async get(uid, allowNull = false) {
		if (!Object.hasOwn(this.applications, uid)) {
			Exception.assertPrecondition(allowNull, "Application '{}' does not exists.", uid);
			return null;
		}
		return this.applications[uid];
	}

	async dump() {
		return Object.fromEntries(
			Object.entries(this.applications).map(([uid, application]) => [uid, application.data()]),
		);
	}

	installRest(api) {
		Log.info("Installing 'Applications' REST");

		// ---- Admin specific API

		api.handle("get", "/admin/applications", async (inputs) => {
			const data = Object.fromEntries(
				Object.entries(this.applications).map(([uid, application]) => [uid, application.dataPublic()]),
			);
			const result = await CollectionPaging.makeFromObject(
				data,
				CollectionPaging.pagingFromParam(inputs.max, inputs.page),
			);
			return {
				data: result.data(),
				next: result.getNextPaging(),
			};
		});
	}
}
