import AbstractTask from "./AbstractTask.js";
import { run } from "jest-cli";
import { createRequire } from "module";
import path from "path";
import { SECTION_NAME, TestConfig, readTestConfig, createJestConfig } from "../test/TestConfig.js";

class TestTask extends AbstractTask<any> {

	constructor() {
		super("Test");
	}

	public getDescription(): string {
		return "Run the unit tests with Jest";
	}

	public async execute(): Promise<void> {
		console.log("test Task run");

		const packageRoot: string = this.getConfig().getEnvironment().getRootPath();
		const appRoot: string = this.getConfig().getEnvironment().getAppRootPath();
		const common = this.getConfig().getCommon();
		const testConfig: TestConfig = readTestConfig(this.getTaskConfig(SECTION_NAME), packageRoot, {
			srcPath: common.getSrcPath(),
			testPath: common.getTestPath(),
			distPath: common.getDistPath()
		});

		const jestSetupPath = path.join(appRoot, "conf/jest.setup.cjs");
		const tsConfigPath = path.join(packageRoot, "tsconfig.json");
		const tsJestPath = path.dirname(createRequire(path.join(appRoot, "package.json")).resolve("ts-jest/package.json"));
		const config: any = createJestConfig(testConfig, packageRoot, jestSetupPath, tsJestPath, tsConfigPath);

		await run(["--config", JSON.stringify(config)], packageRoot);
	}

}

export default TestTask;
