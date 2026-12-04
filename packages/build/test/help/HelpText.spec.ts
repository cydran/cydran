import { TaskSummary, renderOverview, renderTask } from "../../src/help/HelpText.js";

const FIX: TaskSummary = {
	name: "fix",
	description: "Fix things",
	argumentsUsage: "",
	options: [{ name: "yes", description: "Don't ask" }]
};

const HELP: TaskSummary = { name: "help", description: "Show help", argumentsUsage: "[<task>]", options: [] };

describe("renderOverview", () => {

	test("lists the tasks with their options, the sections and the defaults path", () => {
		const text: string = renderOverview([FIX, HELP], [{ name: "common", description: "Directories" }, { name: "eslint-rules", description: "Rules" }], "x/default-config.json");

		expect(text.split("\n")).toEqual([
			"Usage: npx @cydran/build <task> [options]",
			"       npx @cydran/build help <task>",
			"",
			"Tasks:",
			"  fix   Fix things",
			"          --yes  Don't ask",
			"  help  Show help",
			"",
			'Configuration ("cydran-build" in package.json; each section overrides the defaults property by property):',
			"  common        Directories",
			"  eslint-rules  Rules",
			"",
			"Defaults: x/default-config.json"
		]);
	});

});

describe("renderTask", () => {

	test("shows the description, usage and options", () => {
		expect(renderTask(FIX).split("\n")).toEqual(["fix: Fix things", "", "Usage: npx @cydran/build fix [--yes]", "", "Options:", "  --yes  Don't ask"]);
	});

	test("shows the arguments and says when there are no options", () => {
		expect(renderTask(HELP).split("\n")).toEqual(["help: Show help", "", "Usage: npx @cydran/build help [<task>]", "", "No options."]);
	});

});
