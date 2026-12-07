import BannerTask from "./task/BannerTask.js";
import BuildTask from "./task/BuildTask.js";
import CleanTask from "./task/CleanTask.js";
import DocsTask from "./task/DocsTask.js";
import FixTask from "./task/FixTask.js";
import FormatTask from "./task/FormatTask.js";
import InitTask from "./task/InitTask.js";
import HelpTask from "./task/HelpTask.js";
import TestTask from "./task/TestTask.js";
import ValidateTask from "./task/ValidateTask.js";
import TaskExecutor from "./TaskExecutor.js";
import { requireNotNull } from "./Utils.js";

/** Registers the tool's tasks. Each registered task needs a description, which help shows. */
function registerTasks(executor: TaskExecutor): void {
	requireNotNull(executor, "executor");

	executor.register("validate", () => new ValidateTask());
	executor.register("fix", () => new FixTask());
	executor.register("format", () => new FormatTask());
	executor.register("banner", () => new BannerTask());
	executor.register("build", () => new BuildTask());
	executor.register("clean", () => new CleanTask());
	executor.register("test", () => new TestTask());
	executor.register("docs", () => new DocsTask());
	executor.register("init", () => new InitTask());
	executor.register("help", () => new HelpTask(executor));
}

export { registerTasks };
