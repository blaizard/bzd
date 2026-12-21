import ExceptionFactory from "#bzd/nodejs/core/exception.js";
import LogFactory from "#bzd/nodejs/core/log.js";
import Context from "#bzd/apps/job_executor/backend/context.js";
import Args from "#bzd/apps/job_executor/backend/args.js";
import ServicesProvider from "#bzd/nodejs/core/services/provider.js";
import Status from "#bzd/apps/job_executor/backend/status.js";

import Executor from "#bzd/apps/job_executor/backend/executor/executor.js";
import Scheduler from "#bzd/apps/job_executor/backend/scheduler/scheduler.js";

const Exception = ExceptionFactory("commands");
const Log = LogFactory("commands");

export default class Commands {
	constructor(root, options) {
		this.context = new Context(root);
		this.options = Object.assign(
			{
				services: new ServicesProvider(),
			},
			options,
		);
		this.executors = {};
		this.scheduler = new Scheduler(this.executors, this.options);
		this.supported = null;
	}

	async initialize() {
		await this.context.initialize();

		this.supported = await Executor.supported();
		Log.info("Supported executors for this host are: {}", [...this.supported].join(", "));

		const executors = await Executor.discover(this.context, this.supported);
		for (const [uid, executor] of Object.entries(executors)) {
			this.make(uid, executor);
		}

		// Prefill the entries that have not been discovered.
		for (const uid of this.context.getAllJobs()) {
			if (!(uid in this.executors)) {
				const contextJob = this.getContext(uid);
				await this.makeDefault(uid, contextJob);
			}
		}

		for (const [uid, executor] of Object.entries(this.executors)) {
			Log.info("Discovered job '{}' with info: {:?}", uid, await executor.getInfo());
		}
	}

	/// Allocate a jobId for a command, or get it back if it already exists.
	async allocateOrGet(maybeUid = null) {
		const uid = this.context.allocateUid(maybeUid);
		if (uid in this.context.jobs) {
			return this.context.getJob(uid);
		}
		return await this.context.addJob(uid);
	}

	async makeFromSchema(contextJob, schema, data) {
		for (const input of schema.inputs ?? []) {
			if (input.validation === "mandatory") {
				const value = data[input.name];
				Exception.assertPrecondition(
					value !== undefined && value !== null && value !== "",
					"Missing mandatory argument '{}' for job type '{}'.",
					input.name,
					data.type,
				);
			}
		}
		const makeArgs = (visitor) => {
			const updatedData = Object.fromEntries(
				Object.entries(data).map(([key, value]) => {
					const item = schema.inputs.find((item) => item.name == key);
					if (item) {
						return [key, visitor(item.type || "unknown", value, schema)];
					}
					return [key, value];
				}),
			);
			const args = new Args(schema.args, updatedData);
			return visitor("post", args.process(), schema);
		};
		const uid = contextJob.getUid();
		const args = makeArgs((...args) => Executor.getVisitorArgsFunc(schema.type)(...args));
		const executor = await this.makeDefault(uid, contextJob);
		await executor.updateInfo({
			type: schema.type,
			args: args,
			data: data,
		});
	}

	/// Create a command from the default executor.
	async makeDefault(uid, contextJob) {
		// A job might already have an executor (e.g. a preset instance rescheduled after a restart).
		if (uid in this.executors) {
			delete this.executors[uid];
		}
		const executor = await Executor.make(uid, "readonly", contextJob);
		this.make(uid, executor);
		return executor;
	}

	/// Create a command from a predefined executor.
	make(uid, executor) {
		Exception.assert(!(uid in this.executors), "The uid '{}' is already in use.", uid);
		this.executors[uid] = executor;
	}

	getSupportedExecutorTypes() {
		Exception.assert(this.supported !== null, "Supported executor was not computed, missing call to initialize().");
		return this.supported;
	}

	getExecutor(uid) {
		Exception.assertPrecondition(uid in this.executors, "Undefined job id '{}'.", uid);
		return this.executors[uid];
	}

	/// Send a workload to be scheduled.
	async schedule(uid, type) {
		const executor = this.getExecutor(uid);
		return await this.scheduler.schedule(uid, type);
	}

	/// Kill a specific command.
	async terminate(uid, { force = false } = {}) {
		return await this.scheduler.terminate(uid, { force });
	}

	/// Remove a specific job.
	async remove(uid) {
		if (uid in this.executors) {
			await this.terminate(uid, { force: true });
			await this.executors[uid].remove();
			delete this.executors[uid];
		}
	}

	getContext(uid) {
		return this.context.getJob(uid);
	}

	async getInfo(uid) {
		const executor = this.getExecutor(uid);
		return await executor.getInfo();
	}

	async getAllInfo() {
		const uids = Object.keys(this.executors);
		const infos = await Promise.all(uids.map((uid) => this.getInfo(uid)));
		return Object.fromEntries(infos.map((info, index) => [uids[index], info]));
	}

	installCommandWebsocket(context, uid) {
		const executor = this.getExecutor(uid);
		executor.installWebsocket(context);
	}
}
