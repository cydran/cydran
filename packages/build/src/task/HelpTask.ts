import fs from "fs";
import path from "path";
import AbstractTask from "./AbstractTask.js";
import Task from "./Task.js";
import TaskCatalog from "../TaskCatalog.js";
import OPTION_DESCRIPTIONS from "../OptionDescriptions.js";
import SECTION_DESCRIPTIONS from "../help/SectionDescriptions.js";
import { Described, TaskSummary, renderOverview, renderTask } from "../help/HelpText.js";
import { requireNotNull } from "../Utils.js";

/** The usage of the help task's argument. */
const ARGUMENTS_USAGE: string = "[<task>]";

/**
 * Prints the tasks, their options and the configuration sections, or describes one task. Unlike the other tasks it
 * prints only its text: no separators, and no output directories are created.
 */
class HelpTask extends AbstractTask<any> {

	private catalog: TaskCatalog;

	constructor(catalog: TaskCatalog) {
		super("Help");
		this.catalog = requireNotNull(catalog, "catalog");
	}

	public getDescription(): string {
		return "Show this help, or describe one task";
	}

	public getMaxArguments(): number {
		return 1;
	}

	public async run(): Promise<void> {
		await this.execute();
	}

	public async execute(): Promise<void> {
		const taskArguments: string[] = this.getConfig().getTaskArguments();
		const name: string = taskArguments.length > 0 ? taskArguments[0] : null;
		const task: Task = name === null ? null : this.catalog.createTask(name);

		if (name === null) {
			const defaultsPath: string = this.getDefaultsPath();

			this.print(renderOverview(this.summarizeAll(), this.describeSections(defaultsPath), path.relative(this.getConfig().getEnvironment().getRootPath(), defaultsPath)));
		} else if (task === null) {
			console.error(this.catalog.unknownTaskMessage(name));
			process.exit(1);
		} else {
			this.print(renderTask(this.summarize(name, task)));
		}
	}

	private summarizeAll(): TaskSummary[] {
		return this.catalog.getTaskNames().map((name) => this.summarize(name, this.catalog.createTask(name)));
	}

	private summarize(name: string, task: Task): TaskSummary {
		return {
			name: name,
			description: task.getDescription(),
			argumentsUsage: task instanceof HelpTask ? ARGUMENTS_USAGE : "",
			options: [
				...task.getSupportedOptions().map((option) => ({ name: option, description: OPTION_DESCRIPTIONS[option] })),
				...task.getValueOptions().map((option) => ({ name: `${option}=<value>`, description: OPTION_DESCRIPTIONS[option] }))
			]
		};
	}

	/** Describes the sections of the default configuration file that the running tool uses. */
	private describeSections(defaultsPath: string): Described[] {
		const defaults: any = JSON.parse(fs.readFileSync(defaultsPath, "utf8"));

		return Object.keys(defaults)
			.sort()
			.map((name) => ({ name: name, description: SECTION_DESCRIPTIONS[name] }));
	}

	private getDefaultsPath(): string {
		return path.join(this.getConfig().getEnvironment().getAppRootPath(), "bin", "default-config.json");
	}

}

export default HelpTask;
