import AbstractCompoundTask from "./AbstractCompoundTask.js";
import CheckDependenciesTask from "./validate/CheckDependenciesTask.js";
import CheckUnitTestsTask from "./validate/CheckUnitTestsTask.js";
import EsLintTask from "./validate/EsLintTask.js";
import LintPackageJsonTask from "./validate/LintPackageJsonTask.js";
import CheckSourceHeadersTask from "./validate/CheckSourceHeadersTask.js";
import CheckFormattingTask from "./validate/CheckFormattingTask.js";

class ValidateTask extends AbstractCompoundTask {

	constructor() {
		super("Validate");
		this.add(new CheckUnitTestsTask());
		this.add(new CheckDependenciesTask());
		this.add(new LintPackageJsonTask());
		this.add(new CheckSourceHeadersTask());
		this.add(new CheckFormattingTask());
		this.add(new EsLintTask());
	}

	public getDescription(): string {
		return "Check unit tests, dependencies, package.json, source headers, formatting and lint";
	}
	
}

export default ValidateTask;
