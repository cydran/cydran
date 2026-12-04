import Config from "./Config.js";
import SimpleMap from "./SimpleMap.js";
import Task from "./task/Task.js";
import TaskCatalog from "./TaskCatalog.js";
import { requireNotNull } from "./Utils.js";

type TaskFactory = () => Task;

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
		const unsupported: string[] = task === null ? [] : config.getOptions().getUnsupported(task.getSupportedOptions());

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
