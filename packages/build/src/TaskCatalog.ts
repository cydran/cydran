import Task from "./task/Task.js";

/** The registered tasks, as the help task sees them. */
interface TaskCatalog {

	/** The registered task names, sorted. */
	getTaskNames(): string[];

	/** Creates the task registered under the name, or returns null when there is none. */
	createTask(name: string): Task;

	/** The message for a name that is not a registered task. */
	unknownTaskMessage(name: string): string;

}

export default TaskCatalog;
