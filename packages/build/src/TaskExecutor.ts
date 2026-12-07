import Config from "./Config.js";
import SimpleMap from "./SimpleMap.js";
import Task from "./task/Task.js";
import TaskCatalog from "./TaskCatalog.js";
import { requireNotNull } from "./Utils.js";

type TaskFactory = () => Task;

/** The tasks that run in a directory without a package.json. */
const PACKAGE_JSON_OPTIONAL: string[] = ["help", "init"];

function describeMaxArguments(max: number): string {
	let description: string = null;

	if (max === 0) {
		description = "no arguments";
	} else if (max === 1) {
		description = "at most one argument";
	} else {
		description = `at most ${max} arguments`;
	}

	return description;
}

class TaskExecutor implements TaskCatalog {

	private factories: SimpleMap<TaskFactory>;

	constructor() {
		this.factories = {};
	}

	public register(name: string, factory: TaskFactory): void {
		requireNotNull(name, "name");
		requireNotNull(factory, "factory");

		this.factories[name] = factory;
	}

	public getTaskNames(): string[] {
		return Object.keys(this.factories).sort();
	}

	public createTask(name: string): Task {
		const known: boolean = Object.prototype.hasOwnProperty.call(this.factories, name);

		return known ? this.factories[name]() : null;
	}

	public unknownTaskMessage(name: string): string {
		return `${name} is not a task. Tasks: ${this.getTaskNames().join(", ")}`;
	}

	public async execute(name: string, config: Config): Promise<void> {
		const task: Task = this.createTask(name);
		const extra: string[] = task === null ? [] : config.getTaskArguments().slice(task.getMaxArguments());
		const unsupported: string[] = task === null ? [] : config.getOptions().getUnsupported(task.getSupportedOptions(), task.getValueOptions());
		const flagsWithValue: string[] = task === null ? [] : config.getOptions().getFlagsWithValue(task.getSupportedOptions());
		const valuesMissing: string[] = task === null ? [] : config.getOptions().getValuesMissing(task.getValueOptions());
		const packageMissing: boolean = task !== null && config.getPackageJson() === null && PACKAGE_JSON_OPTIONAL.indexOf(name) === -1;

		if (task === null) {
			console.error(this.unknownTaskMessage(name));
			process.exit(1);
		} else if (extra.length > 0) {
			console.error(`${name} takes ${describeMaxArguments(task.getMaxArguments())}: ${extra.join(" ")}`);
			process.exit(1);
		} else if (unsupported.length > 0) {
			for (const option of unsupported) {
				console.error(`${option} is not an option of ${name}`);
			}

			process.exit(1);
		} else if (flagsWithValue.length > 0) {
			for (const option of flagsWithValue) {
				console.error(`--${option} of ${name} takes no value`);
			}

			process.exit(1);
		} else if (valuesMissing.length > 0) {
			for (const option of valuesMissing) {
				console.error(`--${option} of ${name} needs a value, as --${option}=<value>`);
			}

			process.exit(1);
		} else if (packageMissing) {
			console.error(`There is no package.json in ${config.getEnvironment().getRootPath()}. Run "npx @cydran/build init" to create one.`);
			process.exit(1);
		} else {
			task.setConfig(config);

			try {
				await task.run();
			} catch (error) {
				console.error((error as Error).message);
				process.exit(1);
			}
		}
	}

}

export { TaskFactory };
export default TaskExecutor;
