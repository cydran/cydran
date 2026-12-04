import AbstractTask from "./AbstractTask.js";
import { SECTION_NAME, DocsConfig, readDocsConfig, createTypedocOptions } from "../apidocs/DocsConfig.js";
import { generate } from "../apidocs/Typedoc.js";

class DocsTask extends AbstractTask<any> {

	constructor() {
		super("Docs");
	}

	public getDescription(): string {
		return "Generate the API documentation into the docs directory, replacing its contents";
	}

	public async execute(): Promise<void> {
		const packageRoot: string = this.getConfig().getEnvironment().getRootPath();
		const common = this.getConfig().getCommon();
		const docsConfig: DocsConfig = readDocsConfig(this.getTaskConfig(SECTION_NAME), packageRoot, {
			srcPath: common.getSrcPath(),
			testPath: common.getTestPath(),
			distPath: common.getDistPath(),
			workPath: common.getWorkPath()
		}, this.getConfig().getPackageJson()["name"]);

		await generate(createTypedocOptions(docsConfig, packageRoot));
	}

}

export default DocsTask;
