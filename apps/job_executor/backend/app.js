import ExceptionFactory from "#bzd/nodejs/core/exception.js";
import LogFactory from "#bzd/nodejs/core/log.js";
import APIv1 from "#bzd/api.json" with { type: "json" };
import Args from "#bzd/apps/job_executor/backend/args.js";
import Backend from "#bzd/nodejs/vue/apps/backend.js";
import Commands from "#bzd/apps/job_executor/backend/commands.js";
import pathlib from "#bzd/nodejs/utils/pathlib.js";
import { configInstances, configJobs, configSandbox } from "#bzd/apps/job_executor/backend/config_nodejs.js";
import { FileNotFoundError } from "#bzd/nodejs/db/storage/storage.js";

const Exception = ExceptionFactory("backend");
const Log = LogFactory("backend");

(async () => {
	const backend = Backend.makeFromCli(process.argv)
		.useAuthentication()
		.useRest(APIv1.rest)
		.useWebsocket(APIv1.websocket)
		.useMCP()
		.useStatistics()
		.useServices()
		.useLoggerMemory()
		.setup();

	let commands = new Commands(pathlib.path(configSandbox()), {
		services: backend.services.makeProvider("commands"),
	});
	await commands.initialize();

	// Filter jobs.
	const jobs = Object.fromEntries(
		Object.entries(configJobs()).filter(([name, job]) => {
			if (!commands.getSupportedExecutorTypes().has(job.type)) {
				Log.warning("Ignoring job '{}' with type '{}'.", name, job.type);
				return false;
			}
			return true;
		}),
	);

	const jobsDescription = Object.entries(jobs)
		.map(([name, job]) => (job.description ? `- ${name}: ${job.description}` : `- ${name}`))
		.join("\n");

	backend.mcp.addRoute(
		"/x/@mcp/jobs",
		async (tool, args) => {
			switch (tool) {
				case "sessions": {
					const infos = await commands.getAllInfo();
					return {
						sessions: Object.entries(infos).map(([id, info]) => {
							const metadata = Object.fromEntries(Object.entries(info).filter(([key]) => key !== "data"));
							return { id, ...metadata };
						}),
					};
				}
				case "create_session": {
					const uid = await schedule(
						() => {
							const schema = jobs[args.type];
							Exception.assertPrecondition(schema, "Job type is not known: {}", args.type);
							const inputs = Object.assign({}, schema.default, args.args, {
								type: args.type,
							});
							for (const input of schema.inputs ?? []) {
								if (input.validation === "mandatory") {
									const value = inputs[input.name];
									Exception.assertPrecondition(
										value !== undefined && value !== null && value !== "",
										"Missing mandatory argument '{}' for job type '{}'.",
										input.name,
										args.type,
									);
								}
							}
							return inputs;
						},
						{ type: "immediately" },
					);
					return { id: uid };
				}
				case "close_session": {
					const info = await commands.terminate(args.id);
					return { id: args.id, ...info };
				}
				default:
					Exception.unreachable("Unsupported tool '{}'", tool);
			}
		},
		{
			tools: {
				sessions: {
					description:
						"List all sessions (jobs) with their id, status, type, arguments, scheduler, and timing information.",
				},
				create_session: {
					description: "Create and run a new session (job).",
					parameters: {
						type: "object",
						properties: {
							type: {
								type: "string",
								description: jobsDescription
									? `Job type to run. Available types:\n${jobsDescription}`
									: "Job type to run.",
								enum: Object.keys(jobs),
							},
							args: {
								type: "object",
								description: "Job inputs keyed by input name.",
								additionalProperties: true,
							},
						},
						required: ["type"],
						additionalProperties: false,
					},
				},
				close_session: {
					description: "Terminate a running session (job) without deleting it.",
					parameters: {
						type: "object",
						properties: {
							id: {
								type: "string",
								description: "Session (job) identifier.",
							},
						},
						required: ["id"],
						additionalProperties: false,
					},
				},
			},
		},
	);

	async function schedule(getInputs, scheduler, maybeUid = null) {
		const contextJob = await commands.allocateOrGet(maybeUid);
		const uid = contextJob.getUid();

		try {
			const inputs = await getInputs(contextJob);
			Exception.assertPrecondition(inputs.type in jobs, "Job type is not known: {}", inputs.type);

			// Build the input data.
			await commands.makeFromSchema(contextJob, jobs[inputs.type], inputs);
			await commands.schedule(uid, scheduler);

			Log.info("Executing job {} with scheduler type '{}'.", uid, scheduler.type);
		} catch (error) {
			Log.error("Executing job {}", uid);
			await commands.remove(uid);
			throw error;
		}

		return uid;
	}

	// Run preset instances.
	for (const [uid, instance] of Object.entries(configInstances())) {
		if (!(instance.type in jobs)) {
			Log.warning("Ignoring instance '{}' with job type '{}'.", uid, instance.type);
			continue;
		}

		const scheduler = instance.scheduler ?? { type: "queue" };
		await schedule(
			() => {
				return Object.assign(
					{
						type: instance.type,
					},
					instance.args,
				);
			},
			scheduler,
			uid,
		);
	}

	backend.rest.handle("post", "/job/send", async function () {
		const uid = await schedule(
			async (contextJob) => {
				return await this.processForm(async (key, file, info) => {
					const path = ["inputs", info.name];
					await contextJob.write(path, file);
					return path.join("/");
				});
			},
			/*scheduler*/ { type: "immediately" },
		);

		return {
			job: uid,
		};
	});

	backend.rest.handle("get", "/jobs", async (inputs) => {
		return {
			jobs: await commands.getAllInfo(),
			timestamp: Date.now(),
		};
	});

	backend.rest.handle("get", "/jobs-schema", async (inputs) => {
		return jobs;
	});

	backend.rest.handle("post", "/job/{id}/start", async (inputs) => {
		const info = await commands.schedule(inputs.id, { type: "immediately" });
		return {
			info: info,
		};
	});

	backend.rest.handle("delete", "/job/{id}/cancel", async (inputs) => {
		const info = await commands.terminate(inputs.id);
		return {
			info: info,
		};
	});

	backend.rest.handle("delete", "/job/{id}/delete", async (inputs) => {
		await commands.remove(inputs.id);
	});

	backend.rest.handle("post", "/files/{id}", async function (inputs) {
		try {
			const maxOrPaging = "paging" in inputs ? inputs.paging : 50;
			const contextJob = commands.getContext(inputs.id);
			const result = await contextJob.list(inputs.path, maxOrPaging, /*includeMetadata*/ true);

			return {
				data: result.data(),
				next: result.getNextPaging(),
			};
		} catch (e) {
			if (e instanceof FileNotFoundError) {
				throw this.httpError(404, "Not Found");
			}
			throw e;
		}
	});

	backend.rest.handle(
		"get",
		"/file/{id}",
		async function (inputs) {
			const contextJob = commands.getContext(inputs.id);
			try {
				const pathList = inputs.path.split("/");
				const metadata = await contextJob.metadata(pathList);
				if (metadata.size) {
					this.setHeader("Content-Length", metadata.size);
				}
				this.setHeader("Content-Disposition", 'attachment; filename="' + encodeURI(metadata.name) + '"');
				return await contextJob.read(pathList);
			} catch (e) {
				if (e instanceof FileNotFoundError) {
					throw this.httpError(404, "Not Found");
				}
				throw e;
			}
		},
		{
			timeoutS: 10 * 60, // 10min timeout
		},
	);

	backend.websocket.handle("/job/{id}", (context) => {
		const uid = context.getParam("id");
		commands.installCommandWebsocket(context, uid);
	});

	await backend.start();
})();
