import Config from "./Config.js";
import SimpleMap from "./SimpleMap.js";
import Task from "./task/Task.js";
import Type from "./Type.js";

class TaskExecutor {

	private tasks: SimpleMap<Type<Task>>;

	constructor() {
		this.tasks = {};
	}

	public register(name: string, type: Type<Task>): void {
		this.tasks[name] = type;
	}

	public async execute(name: string, config: Config): Promise<void> {
		const known: boolean = Object.prototype.hasOwnProperty.call(this.tasks, name);
		const task: Task = known ? new this.tasks[name](config) : null;
		const unsupported: string[] = known ? config.getOptions().getUnsupported(task.getSupportedOptions()) : [];

		if (!known) {
			console.error(`${name} is not a task. Tasks: ${Object.keys(this.tasks).sort().join(", ")}`);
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

export default TaskExecutor;
