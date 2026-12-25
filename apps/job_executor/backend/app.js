import ExceptionFactory from "#bzd/nodejs/core/exception.js";
import LogFactory from "#bzd/nodejs/core/log.js";
import APIv1 from "#bzd/api.json" with { type: "json" };
import Args from "#bzd/apps/job_executor/backend/args.js";
import Backend from "#bzd/nodejs/vue/apps/backend.js";
import Commands from "#bzd/apps/job_executor/backend/commands.js";
import Status from "#bzd/apps/job_executor/backend/status.js";
import pathlib from "#bzd/nodejs/utils/pathlib.js";
import { delayMs } from "#bzd/nodejs/utils/delay.js";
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

	const jobsArgsDescription = Object.entries(jobs)
		.map(([name, job]) => {
			const lines = [`- ${name}:`];
			const inputs = job.inputs ?? [];
			if (inputs.length === 0) {
				lines.push("    No inputs.");
			}
			for (const input of inputs) {
				const details = [input.validation === "mandatory" ? "required" : "optional", input.type ?? "Input"];
				if (input.caption) {
					details.push(input.caption);
				}
				if (input.default !== undefined) {
					details.push(`default: ${JSON.stringify(input.default)}`);
				}
				if (input.list) {
					details.push(`choices: ${JSON.stringify(input.list)}`);
				}
				lines.push(`    ${input.name} (${details.join(", ")})`);
			}
			const example = Object.assign({}, job.default ?? {});
			for (const input of inputs) {
				if (example[input.name] === undefined && input.validation === "mandatory") {
					if (Array.isArray(input.list) && input.list.length > 0) {
						example[input.name] = input.list[0];
					} else if (input.type === "File") {
						example[input.name] = "<file path>";
					} else {
						example[input.name] = `<${input.name}>`;
					}
				}
			}
			if (Object.keys(example).length > 0) {
				lines.push(`    Example: ${JSON.stringify(example)}`);
			}
			if (job.stdin) {
				lines.push("    Supports stdin: send interactive input with write_session_input.");
			}
			return lines.join("\n");
		})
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
				case "list_files": {
					const path = args.path ?? "";
					let result;
					try {
						result = await commands.getContext(args.id).list(path, args.paging ?? 50, true);
					} catch (e) {
						if (e instanceof FileNotFoundError) {
							throw Exception.makePreconditionException("File not found: '{}'", path);
						}
						throw e;
					}
					return {
						id: args.id,
						path: path,
						data: result.data(),
						next: result.getNextPaging(),
					};
				}
				case "create_session": {
					const uid = await schedule(
						() => {
							const schema = jobs[args.type];
							Exception.assertPrecondition(schema, "Job type is not known: {}", args.type);
							return Object.assign({}, schema.default, args.args, {
								type: args.type,
							});
						},
						{ type: "immediately" },
					);
					const info = await commands.getInfo(uid);
					return {
						id: uid,
						status: info.status,
						type: info.type,
						args: info.args,
					};
				}
				case "close_session": {
					const info = await commands.terminate(args.id);
					return { id: args.id, ...info };
				}
				case "read_session_output": {
					const offset = args.offset ?? 0;
					const deadline = Date.now() + (args.timeoutS ?? 0) * 1000;
					let info;
					let result;
					do {
						info = await commands.getInfo(args.id);
						result = commands.getExecutor(args.id).readOutput(offset);
						const active = info.status === Status.idle || info.status === Status.running;
						if (!active || result.data || result.truncated || Date.now() >= deadline) {
							break;
						}
						await delayMs(100);
					} while (true);
					return { id: args.id, status: info.status, ...result };
				}
				case "write_session_input": {
					const info = await commands.getInfo(args.id);
					Exception.assertPrecondition(info.status === Status.running, "Session '{}' is not running.", args.id);
					commands.getExecutor(args.id).writeToStdin(args.data);
					return {
						id: args.id,
						status: info.status,
						written: Buffer.byteLength(args.data, "utf8"),
					};
				}
				default:
					Exception.unreachable("Unsupported tool '{}'", tool);
			}
		},
		{
			instructions: [
				"Use list_files to browse the sandbox of a job.",
				"To download a file, use the REST API: GET /api/v1/file/{id}?path=<sandbox-relative-path>.",
				"To upload or replace a file, use the REST API: PUT /api/v1/file/{id}?path=<sandbox-relative-path> with the raw file content as the request body.",
				"Paths are relative to the job sandbox; absolute paths and paths escaping the sandbox are rejected.",
				"REST endpoints use the same authentication as the web API.",
			].join("\n"),
			tools: {
				sessions: {
					description:
						"List all sessions (jobs) with their id, status, type, arguments, scheduler, and timing information.",
				},
				list_files: {
					description:
						"List files and directories in the sandbox of a session at a given path. Use the REST API to download (GET /api/v1/file/{id}?path=<path>) or upload (PUT /api/v1/file/{id}?path=<path>) file contents.",
					parameters: {
						type: "object",
						properties: {
							id: {
								type: "string",
								description: "Session (job) identifier.",
							},
							path: {
								type: "string",
								default: "",
								description: "Sandbox-relative directory path, empty for the sandbox root.",
							},
							paging: {
								type: ["integer", "object"],
								properties: {
									page: {
										type: "integer",
										minimum: 0,
									},
									max: {
										type: "integer",
										minimum: 1,
									},
								},
								additionalProperties: false,
								default: 50,
								description:
									"Pagination setting: either the maximum number of entries (default 50) or a pagination object {page, max} from a previous next field.",
							},
						},
						required: ["id"],
						additionalProperties: false,
					},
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
								description: `Job inputs keyed by input name. Required inputs must be non-empty. Schema and example per job type:\n${jobsArgsDescription}`,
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
				read_session_output: {
					description:
						"Read output (stdout/stderr) from a session. Use the returned nextOffset as the offset for the next call to read only new output. Set timeoutS > 0 to wait for new output or session termination instead of polling.",
					parameters: {
						type: "object",
						properties: {
							id: {
								type: "string",
								description: "Session (job) identifier.",
							},
							offset: {
								type: "integer",
								minimum: 0,
								default: 0,
								description:
									"Character offset in the session output to read from, use nextOffset from the previous call.",
							},
							timeoutS: {
								type: "number",
								minimum: 0,
								maximum: 60,
								default: 0,
								description:
									"Maximum time in seconds to wait for new output or session termination. Use 0 to return immediately.",
							},
						},
						required: ["id"],
						additionalProperties: false,
					},
				},
				write_session_input: {
					description:
						"Write data to a session's standard input. Include a newline character to submit a line (e.g. 'ls\\n').",
					parameters: {
						type: "object",
						properties: {
							id: {
								type: "string",
								description: "Session (job) identifier.",
							},
							data: {
								type: "string",
								description: "Data to write verbatim to standard input.",
							},
						},
						required: ["id", "data"],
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
				const metadata = await contextJob.metadata(inputs.path);
				if (metadata.size) {
					this.setHeader("Content-Length", metadata.size);
				}
				this.setHeader("Content-Disposition", 'attachment; filename="' + encodeURI(metadata.name) + '"');
				return await contextJob.read(inputs.path);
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

	backend.rest.handle(
		"put",
		"/file/{id}",
		async function (inputs) {
			const contextJob = commands.getContext(inputs.id);
			await contextJob.write(inputs.path, this.getBodyStream());
			return {
				id: inputs.id,
				path: inputs.path,
			};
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
