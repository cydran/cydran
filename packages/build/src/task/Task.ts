import Config from "../Config.js";

interface Task {

	run(): Promise<void>;

	setConfig(config: Config): void;

	getName(): string;

	/** A one-line description shown by the help task, or null for a task that is not registered. */
	getDescription(): string;

	/** The options the task accepts without a value (--name). */
	getSupportedOptions(): string[];

	/** The options the task accepts with a value (--name=value). */
	getValueOptions(): string[];

	/** The number of arguments after the task name, other than options, that the task accepts. */
	getMaxArguments(): number;

}

export default Task;
