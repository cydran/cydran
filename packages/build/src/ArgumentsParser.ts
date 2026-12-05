import { requireNotNull } from './Utils.js';
import Options from './Options.js';

const DEFAULT_TASK_NAME: string = "help";

const FIRST_ARGUMENT_INDEX: number = 2;

const OPTION_PREFIX: string = "--";

class ArgumentsParser {

	private arguments: string[];

	private taskName: string;

	private options: Options;

	private taskArguments: string[];

	constructor(args: string[]) {
		this.arguments = requireNotNull(args, "args");

		const taskArguments: string[] = this.arguments.slice(FIRST_ARGUMENT_INDEX);
		const hasTaskName: boolean = taskArguments.length > 0 && taskArguments[0].indexOf(OPTION_PREFIX) !== 0;
		const values: string[] = hasTaskName ? taskArguments.slice(1) : taskArguments;
		const isOption: (value: string) => boolean = (value) => !hasTaskName || value.indexOf(OPTION_PREFIX) === 0;

		this.taskName = hasTaskName ? taskArguments[0] : DEFAULT_TASK_NAME;
		this.options = new Options(values.filter((value) => isOption(value)));
		this.taskArguments = values.filter((value) => !isOption(value));
	}

	public getTaskName(): string {
		return this.taskName;
	}

	public getOptions(): Options {
		return this.options;
	}

	/**
	 * Returns the arguments after the task name that are not options (that don't start with "--"). Without a task
	 * name, every value is an option.
	 */
	public getTaskArguments(): string[] {
		return this.taskArguments;
	}

	public getArguments(): string[] {
		return this.arguments;
	}

}

export default ArgumentsParser;
