import fs from "fs";
import os from "os";
import path from "path";
import AbstractTask from "../../src/task/AbstractTask.js";
import Config from "../../src/Config.js";
import CommonImpl from "../../src/config/CommonImpl.js";
import EnvironmentImpl from "../../src/EnvironmentImpl.js";
import Options from "../../src/Options.js";

const PACKAGE_ROOT: string = fs.mkdtempSync(path.join(os.tmpdir(), "abstract-task-"));

const COMMON_SECTION: any = { srcDirectory: "src", testDirectory: "test", distDirectory: "dist", workDirectory: "target" };

/** Records which of the package's directories exist when the task executes. */
class RecordingTask extends AbstractTask<any> {

	public seen: string[] = null;

	constructor() {
		super("Recording");
	}

	public async execute(): Promise<void> {
		this.seen = fs.readdirSync(PACKAGE_ROOT);
	}

}

function createConfig(): Config {
	const environment: EnvironmentImpl = new EnvironmentImpl(PACKAGE_ROOT);
	const common: CommonImpl = new CommonImpl(environment, (root: string, child: string) => path.resolve(PACKAGE_ROOT, child), COMMON_SECTION);

	return new Config(environment, common, { common: COMMON_SECTION }, {}, new Options([]), []);
}

beforeAll(() => {
	jest.spyOn(console, "log").mockImplementation(() => undefined);
});

afterAll(() => {
	jest.restoreAllMocks();
	fs.rmSync(PACKAGE_ROOT, { recursive: true, force: true });
});

describe("AbstractTask", () => {

	test("running a task creates neither the output nor the work directory", async () => {
		const task: RecordingTask = new RecordingTask();
		task.setConfig(createConfig());

		await task.run();

		expect(task.seen).toEqual([]);
		expect(fs.readdirSync(PACKAGE_ROOT)).toEqual([]);
	});

});
