import fs from "fs";
import path from "path";
import Environment from "../Environment.js";
import EnvironmentImpl from "../EnvironmentImpl.js";
import Config from "../Config.js";
import CommonImpl from './CommonImpl.js';
import DEFAULT_CONFIG from "../default-config.json" with { type: 'json' };
import { loadJson, requireNotNull } from "../Utils.js";
import { mergeConfig } from "./MergeConfig.js";
import Common from "./Common.js";
import Options from "../Options.js";

class ConfigFactory {

	private appRootPath: string;

	constructor(appRootPath: string) {
		this.appRootPath = requireNotNull(appRootPath, "appRootPath");
	}

	public create(options: Options, taskArguments: string[]): Config {
		requireNotNull(options, "options");
		requireNotNull(taskArguments, "taskArguments");

		const resolver: (rootPath: string, childPath: string) => string = (rootPath, childPath) => path.resolve(rootPath, childPath);
		const environment: Environment = new EnvironmentImpl(this.appRootPath);

		const packageJsonPath = path.resolve(environment.getRootPath(), "package.json");
		const packageJson = fs.existsSync(packageJsonPath) ? loadJson(packageJsonPath) : null;
		const packageJsonConfig = packageJson === null ? undefined : packageJson["cydran-build"];
		const raw = mergeConfig(DEFAULT_CONFIG, packageJsonConfig);
		const common: Common = new CommonImpl(environment, resolver, raw["common"]);
		const config: Config = new Config(environment, common, raw, packageJson, options, taskArguments);

		return config;
	}

	private loadConfig(): any {
	}

}

export default ConfigFactory;
