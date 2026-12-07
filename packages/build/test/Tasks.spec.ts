import fs from "fs";
import path from "path";
import TaskExecutor from "../src/TaskExecutor.js";
import { registerTasks } from "../src/Tasks.js";
import OPTION_DESCRIPTIONS from "../src/OptionDescriptions.js";
import SECTION_DESCRIPTIONS from "../src/help/SectionDescriptions.js";
import Task from "../src/task/Task.js";

// The modules that load dependency-cruiser, ESLint, npm-package-json-lint, Prettier, typedoc and the prompt library are replaced: this
// CommonJS test setup can't load those tools, and the tasks are only created here, never run.
jest.mock("../src/task/validate/CheckDependenciesTask", () => ({ __esModule: true, default: class { getSupportedOptions(): string[] { return []; } getValueOptions(): string[] { return []; } } }));
jest.mock("../src/task/validate/EsLintTask", () => ({ __esModule: true, default: class { getSupportedOptions(): string[] { return []; } getValueOptions(): string[] { return []; } } }));
jest.mock("../src/task/validate/LintPackageJsonTask", () => ({ __esModule: true, default: class { getSupportedOptions(): string[] { return []; } getValueOptions(): string[] { return []; } } }));
jest.mock("../src/format/FormatSource", () => ({}));
jest.mock("../src/format/LayoutPlugin", () => ({}));
jest.mock("../src/apidocs/Typedoc", () => ({}));
jest.mock("../src/init/Prompts", () => ({}));

function createExecutor(): TaskExecutor {
	const executor: TaskExecutor = new TaskExecutor();
	registerTasks(executor);

	return executor;
}

describe("registered tasks", () => {

	test("are the tool's ten tasks", () => {
		expect(createExecutor().getTaskNames()).toEqual(["banner", "build", "clean", "docs", "fix", "format", "help", "init", "test", "validate"]);
	});

	test("each have a description", () => {
		const executor: TaskExecutor = createExecutor();

		for (const name of executor.getTaskNames()) {
			const description: string = executor.createTask(name).getDescription();

			expect({ name: name, described: typeof description === "string" && description.length > 0 }).toEqual({ name: name, described: true });
		}
	});

	test("support only described options", () => {
		const executor: TaskExecutor = createExecutor();

		for (const name of executor.getTaskNames()) {
			const task: Task = executor.createTask(name);

			for (const option of [...task.getSupportedOptions(), ...task.getValueOptions()]) {
				expect({ name: name, option: option, described: OPTION_DESCRIPTIONS[option] !== undefined }).toEqual({ name: name, option: option, described: true });
			}
		}
	});

	test("take bare arguments only for help", () => {
		const executor: TaskExecutor = createExecutor();
		const counts: number[] = executor.getTaskNames().map((name) => executor.createTask(name).getMaxArguments());

		expect(counts).toEqual([0, 0, 0, 0, 0, 0, 1, 0, 0, 0]);
	});

	test("fail an unknown name with the list of tasks", () => {
		expect(createExecutor().createTask("biuld")).toBeNull();
		expect(createExecutor().unknownTaskMessage("biuld")).toBe("biuld is not a task. Tasks: banner, build, clean, docs, fix, format, help, init, test, validate");
	});

});

describe("section descriptions", () => {

	test("cover exactly the sections of the default configuration", () => {
		const defaults: any = JSON.parse(fs.readFileSync(path.resolve(__dirname, "../src/default-config.json"), "utf8"));

		expect(Object.keys(SECTION_DESCRIPTIONS).sort()).toEqual(Object.keys(defaults).sort());
	});

});
