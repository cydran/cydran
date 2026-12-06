import ArgumentsParser from "../src/ArgumentsParser.js";

function parse(...values: string[]): ArgumentsParser {
	return new ArgumentsParser(["node", "index.js", ...values]);
}

describe("ArgumentsParser", () => {

	test("takes the first value as the task name", () => {
		const parser: ArgumentsParser = parse("build");

		expect(parser.getTaskName()).toBe("build");
		expect(parser.getTaskArguments()).toEqual([]);
		expect(parser.getOptions().getUnsupported([])).toEqual([]);
	});

	test("defaults the task name to help", () => {
		expect(parse().getTaskName()).toBe("help");
	});

	test("keeps options and bare arguments apart after the task name", () => {
		const parser: ArgumentsParser = parse("help", "build", "--yes", "test");

		expect(parser.getTaskName()).toBe("help");
		expect(parser.getTaskArguments()).toEqual(["build", "test"]);
		expect(parser.getOptions().has("yes")).toBe(true);
		expect(parser.getOptions().getUnsupported(["yes"])).toEqual([]);
	});

	test("treats every value as an option when there is no task name", () => {
		const parser: ArgumentsParser = parse("--yes", "build");

		expect(parser.getTaskName()).toBe("help");
		expect(parser.getTaskArguments()).toEqual([]);
		expect(parser.getOptions().getUnsupported([])).toEqual(["--yes", "build"]);
	});

	test("keeps the raw arguments", () => {
		expect(parse("fix", "--yes").getArguments()).toEqual(["node", "index.js", "fix", "--yes"]);
	});

});
