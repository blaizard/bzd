import ExceptionFactory from "#bzd/nodejs/core/exception.js";
import LogFactory from "#bzd/nodejs/core/log.js";
import Command from "#bzd/nodejs/vue/components/terminal/backend/local/command.js";
import { Status } from "#bzd/nodejs/utils/run.js";

const Exception = ExceptionFactory("terminal", "docker");
const Log = LogFactory("terminal", "docker");

export default class CommandDocker extends Command {
	constructor(name, options) {
		super(options);
		this.name = name;
		this.width = 120;
		this.height = 30;
	}

	async _startDockerContainer(args) {
		Exception.assertPrecondition(Array.isArray(args), "Arguments must be an array.");
		Exception.assertPrecondition(args.length >= 1, "There must be at least 1 argument.");

		this.setStatus(Status.running);
		await this.localCommandToOutput(["docker", "run", "--rm", "-it", "--name", this.name, "--detach", ...args]).join();
	}

	async _monitorDockerContainer() {
		Exception.assertPrecondition(this.result === null, "Monitoring already started.");

		this.setStatus(Status.running);
		this.result = this.localCommandToOutput(
			[
				"nodejs/vue/components/terminal/backend/local/bin/terminal",
				"--",
				"docker",
				"attach",
				"--detach-keys=",
				this.name,
			],
			{ ignoreFailure: true },
		);
		this.result.on("status", (status) => {
			if ([Status.completed, Status.failed, Status.cancelled].includes(status)) {
				this.result = null;
			}
			this.setStatus(status);
		});
		await this.resize(this.width, this.height);
	}

	/// Monitor an existing container.
	async attach() {
		await this._monitorDockerContainer();
	}

	/// Start and monitor an existing container.
	async detach(args) {
		await this._startDockerContainer(args);
		await this._monitorDockerContainer();
	}

	/// Resize the terminal.
	async resize(width, height) {
		this.width = width;
		this.height = height;
		await super.resize(width, height);
	}

	async kill() {
		await this.localCommandToOutput(["docker", "kill", this.name], { ignoreFailure: true }).join();
	}
}
