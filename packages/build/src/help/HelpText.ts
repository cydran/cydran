import { requireNotNull } from "../Utils.js";

const COMMAND: string = "npx @cydran/build";

const OPTION_PREFIX: string = "--";

interface Described {

	name: string;

	description: string;

}

/** What the help text shows for one task. */
interface TaskSummary extends Described {

	/** The usage of the task's arguments, such as "[<task>]", or an empty string. */
	argumentsUsage: string;

	options: Described[];

}

function widthOf(entries: Described[], prefix: string): number {
	return entries.reduce((width, entry) => Math.max(width, (prefix + entry.name).length), 0);
}

function describedLines(entries: Described[], indent: string, prefix: string): string[] {
	const width: number = widthOf(entries, prefix);

	return entries.map((entry) => `${indent}${(prefix + entry.name).padEnd(width)}  ${entry.description}`);
}

function usageOf(task: TaskSummary): string {
	const parts: string[] = [COMMAND, task.name];

	if (task.argumentsUsage.length > 0) {
		parts.push(task.argumentsUsage);
	}

	for (const option of task.options) {
		parts.push(`[${OPTION_PREFIX}${option.name}]`);
	}

	return parts.join(" ");
}

/**
 * The overview: usage, the tasks with their descriptions and options, the configuration sections and the path of the
 * default configuration.
 */
function renderOverview(tasks: TaskSummary[], sections: Described[], defaultsPath: string): string {
	requireNotNull(tasks, "tasks");
	requireNotNull(sections, "sections");
	requireNotNull(defaultsPath, "defaultsPath");

	const width: number = widthOf(tasks, "");
	const lines: string[] = [`Usage: ${COMMAND} <task> [options]`, `       ${COMMAND} help <task>`, "", "Tasks:"];

	for (const task of tasks) {
		lines.push(`  ${task.name.padEnd(width)}  ${task.description}`);
		lines.push(...describedLines(task.options, " ".repeat(width + 6), OPTION_PREFIX));
	}

	lines.push("");
	lines.push('Configuration ("cydran-build" in package.json; each section overrides the defaults property by property):');
	lines.push(...describedLines(sections, "  ", ""));
	lines.push("");
	lines.push(`Defaults: ${defaultsPath}`);

	return lines.join("\n");
}

/** One task: its description, usage and options. */
function renderTask(task: TaskSummary): string {
	requireNotNull(task, "task");

	const lines: string[] = [`${task.name}: ${task.description}`, "", `Usage: ${usageOf(task)}`, ""];

	if (task.options.length > 0) {
		lines.push("Options:");
		lines.push(...describedLines(task.options, "  ", OPTION_PREFIX));
	} else {
		lines.push("No options.");
	}

	return lines.join("\n");
}

export { Described, TaskSummary, renderOverview, renderTask };
