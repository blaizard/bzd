import ExceptionFactory from "#bzd/nodejs/core/exception.js";
import LogFactory from "#bzd/nodejs/core/log.js";
import Event from "#bzd/nodejs/core/event.js";
import Lock from "#bzd/nodejs/core/lock.js";
import Status from "#bzd/apps/job_executor/backend/status.js";

import ExecutorReadonly from "#bzd/apps/job_executor/backend/executor/executor_readonly.js";
import ExecutorShell from "#bzd/apps/job_executor/backend/executor/executor_shell.js";
import ExecutorBazel from "#bzd/apps/job_executor/backend/executor/executor_bazel.js";
import ExecutorDocker from "#bzd/apps/job_executor/backend/executor/executor_docker.js";

const Exception = ExceptionFactory("backend", "executor");
const Log = LogFactory("backend", "executor");

/// Top level class for executors, this is a wrapper around all available executors.
///
/// It connects the executor with their context.
export default class Executor {
	static ExecutorClasses = {
		readonly: ExecutorReadonly,
		shell: ExecutorShell,
		bazel: ExecutorBazel,
		docker: ExecutorDocker,
	};

	constructor(executor, maybeContextJob, options) {
		this.executor = executor;
		this.maybeContextJob = maybeContextJob;
		this.options = Object.assign(
			{
				/// Maximum number of bytes in the stdout.
				maxOutputSize: 10000,
			},
			options,
		);
		this.lock = new Lock();
		this.infoLock = new Lock();

		this.info = {
			type: this.executor.constructor.type,
		};
		this.output = [];
		this.outputSize = 0;
		// Number of characters dropped from the front of the output buffer.
		this.outputOffset = 0;
		this.event = new Event();
		this.event.on("output", (data) => {
			this.output.push(data);
			this.outputSize += data.length;
			while (this.outputSize > this.options.maxOutputSize) {
				const removed = this.output.shift();
				this.outputSize -= removed.length;
				this.outputOffset += removed.length;
			}
		});
	}

	/// Factory to make an executor from its type.
	static async make(uid, type, contextJob) {
		Exception.assert(type in Executor.ExecutorClasses, "No executor type '{}' available.", type);
		const executor = new Executor.ExecutorClasses[type](uid, contextJob);
		return await Executor.makeFromExecutor(executor, contextJob);
	}

	/// Factory to make an executor from a typed-executor.
	static async makeFromExecutor(executor, maybeContextJob) {
		const wrapper = new Executor(executor, maybeContextJob);
		await wrapper.initialize();
		return wrapper;
	}

	/// Reset an existing executor.
	async reset() {
		const info = await this.getInfo();
		Exception.assertPrecondition(
			info.type in Executor.ExecutorClasses,
			"This executor is not associated with a valid type: '{}'.",
			info.type,
		);
		Exception.assertPrecondition(this.maybeContextJob, "This executor does not have a valid context.");
		Exception.assertPrecondition(info.status != Status.running, "This executor is already running.");
		const executor = new Executor.ExecutorClasses[info.type](this.maybeContextJob.getUid(), this.maybeContextJob);
		this.executor = executor;
		await this.attach();
	}

	/// Get the list of supported executors.
	static async supported() {
		let supported = new Set();
		for (const ExecutorClass of Object.values(Executor.ExecutorClasses)) {
			if (await ExecutorClass.isSupported()) {
				supported.add(ExecutorClass.type);
			}
		}
		return supported;
	}

	/// Discover existing jobs if any.
	static async discover(context, supported) {
		let discovered = {};
		for (const ExecutorClass of Object.values(Executor.ExecutorClasses)) {
			if (!supported.has(ExecutorClass.type)) {
				continue;
			}
			const executors = await ExecutorClass.discover(context);
			for (const [uid, executor] of Object.entries(executors)) {
				Exception.assert(!(uid in discovered), "The executor '{}' was discovered twice.", uid);
				discovered[uid] = await Executor.makeFromExecutor(executor, context.getJob(uid, null));
			}
		}
		return discovered;
	}

	static getVisitorArgsFunc(type) {
		Exception.assert(type in Executor.ExecutorClasses, "No executor type '{}' available.", type);
		return Executor.ExecutorClasses[type].visitorArgs;
	}

	/// Restore the persisted output into memory. Called once at wrapper creation.
	async loadPersistedLogs() {
		if (!this.maybeContextJob) {
			return;
		}
		await this.maybeContextJob.getLogs((line) => {
			this.event.trigger("output", line);
		});
	}

	/// Wire the current inner executor to the wrapper.
	///
	/// Called whenever the inner executor is (re)assigned: at creation and on every reset.
	async attach() {
		await this.lock.acquire(async () => {
			// If a context is associated with this executor.
			if (this.maybeContextJob) {
				this.maybeContextJob.captureOutput(this.executor);
			}
			// If the executor supports websockets.
			if (this.executor.installWebsocket) {
				this.executor.installWebsocket({
					send: (data) => {
						this.event.trigger("output", data);
					},
					read: (onRead) => {
						this.event.on("input", onRead);
					},
					exit: () => {},
				});
			}
		});
	}

	/// Initialize the wrapper: restore the persisted state, then wire the inner executor.
	async initialize() {
		await this.loadPersistedLogs();
		await this.attach();
	}

	writeToStdin(data) {
		this.event.trigger("input", JSON.stringify({ type: "stream", value: data }));
	}

	/// Read buffered output from an absolute character offset.
	readOutput(offset = 0) {
		const end = this.outputOffset + this.outputSize;
		const start = Math.min(Math.max(offset, this.outputOffset), end);
		return {
			data: start < end ? this.output.join("").slice(start - this.outputOffset) : "",
			offset: start,
			nextOffset: end,
			truncated: start > offset,
		};
	}

	writeToStdout(data) {
		this.event.trigger("output", data);
	}

	async execute(args, onTerminate) {
		await this.lock.acquire(async () => {
			await this.executor.execute(args, onTerminate);
		});
	}

	async kill() {
		await this.lock.acquire(async () => {
			if (this.executor.kill) {
				await this.executor.kill();
			}
		});
	}

	async getInfo() {
		return await this.infoLock.acquire(async () => {
			const info = await this.executor.getInfo();
			return await this._updateInfo(info);
		});
	}

	async updateInfo(info) {
		return await this.infoLock.acquire(async () => {
			return await this._updateInfo(info);
		});
	}

	async _updateInfo(info) {
		Object.assign(this.info, info);
		if (this.maybeContextJob) {
			this.info = await this.maybeContextJob.updateInfo(this.info);
		}
		return this.info;
	}

	async remove() {
		await this.lock.acquire(async () => {
			if (this.maybeContextJob) {
				await this.maybeContextJob.destroy();
				this.maybeContextJob = null;
			}
		});
	}

	installWebsocket(context) {
		const onOutput = (data) => {
			context.send(data);
		};
		for (const data of this.output) {
			onOutput(data);
		}
		this.event.on("output", onOutput);
		context.exit(() => {
			this.event.remove("output", onOutput);
		});
		context.read((data) => this.event.trigger("input", data));
	}
}
