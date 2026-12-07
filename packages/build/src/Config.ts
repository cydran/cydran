import { requireNotNull } from "./Utils.js";
import Environment from "./Environment.js";
import Common from "./config/Common.js";
import Options from "./Options.js";

const sections = ["build", "clean", "test", "help", "common"];

class Config {

	private environment: Environment;

	private common: Common;

	private raw: any;

	private packageJson: any;

	private options: Options;

	private taskArguments: string[];

	constructor(environment: Environment, common: Common, raw: any, packageJson: any, options: Options, taskArguments: string[]) {
		this.environment = requireNotNull(environment, "environment");
		this.common = requireNotNull(common, "common");
		this.raw = requireNotNull(raw, "raw");
		this.packageJson = packageJson === undefined ? null : packageJson;
		this.options = requireNotNull(options, "options");
		this.taskArguments = requireNotNull(taskArguments, "taskArguments");
	}

	public getEnvironment(): Environment {
		return this.environment;
	}

	public getCommon(): Common {
		return this.common;
	}

	public getTask<T>(name: string): T {
		return this.raw[name] as T;
	}

	/** The package's package.json, or null when the directory has none (only init and help run then). */
	public getPackageJson(): any {
		return this.packageJson;
	}

	public getOptions(): Options {
		return this.options;
	}

	/** The arguments after the task name that are not options. */
	public getTaskArguments(): string[] {
		return this.taskArguments;
	}

}

export default Config;
