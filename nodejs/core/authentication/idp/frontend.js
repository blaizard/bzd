import IdpClient from "./client.js";

export default {
	install(app, { clients }) {
		const byType = new Map(clients.map((client) => [client.type, client]));
		const api = {
			get(type) {
				return byType.get(type) || new IdpClient({ type: type, label: type, icon: null });
			},
		};
		app.config.globalProperties.$idp = api;
		app.provide("$idp", api);
	},
};
