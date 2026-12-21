import Executor from "#bzd/apps/job_executor/backend/executor/executor.js";
import ExceptionFactory from "#bzd/nodejs/core/exception.js";

const Exception = ExceptionFactory("test", "executor");

class BlockingExecutor {
	static type = "blocking";

	constructor() {
		this.executing = new Promise(() => {});
	}

	getInfo() {
		return {
			status: "running",
			timestampStart: 1,
		};
	}

	async execute() {
		await this.executing;
	}
}

describe("Executor", () => {
	describe("getInfo", () => {
		it("returns info while execution is pending", async () => {
			const executor = new Executor(new BlockingExecutor(), null);
			await executor.initialize();
			executor.execute([], () => {});
			const info = await executor.getInfo();
			Exception.assertEqual(info.status, "running");
			Exception.assertEqual(info.type, "blocking");
		});
	});
});
