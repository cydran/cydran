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

	test("reads an option's value after the first equals sign", () => {
		const options = parse("init", "--name=my-lib", "--description=a=b", "--author=", "--yes").getOptions();

		expect(options.getValue("name")).toBe("my-lib");
		expect(options.getValue("description")).toBe("a=b");
		expect(options.getValue("author")).toBe("");
		expect(options.getValue("license")).toBeNull();
		expect(options.has("yes")).toBe(true);
		expect(options.has("name")).toBe(false);
	});

	test("accepts supported flags and valued options", () => {
		const options = parse("init", "--name=my-lib", "--yes", "--colour=red", "--verbose").getOptions();

		expect(options.getUnsupported(["yes"], ["name"])).toEqual(["--colour=red", "--verbose"]);
	});

	test("finds flags given a value and valued options given none", () => {
		const options = parse("init", "--yes=true", "--name", "--license=MIT").getOptions();

		expect(options.getFlagsWithValue(["yes"])).toEqual(["yes"]);
		expect(options.getValuesMissing(["name", "license"])).toEqual(["name"]);
	});

	test("keeps the raw arguments", () => {
		expect(parse("fix", "--yes").getArguments()).toEqual(["node", "index.js", "fix", "--yes"]);
	});

});
