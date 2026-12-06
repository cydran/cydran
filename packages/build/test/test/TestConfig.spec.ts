import path from "path";
import { readTestConfig, createJestConfig, TestDirectories } from "../../src/test/TestConfig.js";

const PACKAGE_ROOT: string = path.resolve(__dirname, "../..");

const DIRECTORIES: TestDirectories = {
	srcPath: path.join(PACKAGE_ROOT, "src"),
	testPath: path.join(PACKAGE_ROOT, "test"),
	distPath: path.join(PACKAGE_ROOT, "dist")
};

const TOOL_SETUP_FILE: string = "/tool/conf/jest.setup.cjs";

const TS_JEST_PATH: string = "/tool/node_modules/ts-jest";

const TSCONFIG_PATH: string = path.join(PACKAGE_ROOT, "tsconfig.json");

function defaults(): any {
	return {
		coverage: true,
		setupFiles: [],
		verbose: true,
		environment: "jsdom",
		roots: null,
		moduleDirectories: null
	};
}

function jestConfigFor(section: any): any {
	return createJestConfig(readTestConfig(section, PACKAGE_ROOT, DIRECTORIES), PACKAGE_ROOT, TOOL_SETUP_FILE, TS_JEST_PATH, TSCONFIG_PATH);
}

describe("TestConfig", () => {

	test("the default section gives the configuration the test task used before it was configurable", () => {
		expect(jestConfigFor(defaults())).toEqual({
			clearMocks: true,
			collectCoverage: true,
			coverageDirectory: "coverage",
			rootDir: PACKAGE_ROOT,
			roots: ["./test"],
			moduleDirectories: ["./dist", "./src", "./node_modules"],
			passWithNoTests: true,
			testMatch: ["**/?(*.)+(spec|test).[tj]s?(x)"],
			verbose: true,
			testEnvironment: "jsdom",
			setupFilesAfterEnv: [TOOL_SETUP_FILE],
			transform: {
				"^.+\\.tsx?$": [TS_JEST_PATH, { tsconfig: TSCONFIG_PATH }]
			}
		});
	});

	test("each setting changes only its Jest option", () => {
		const base: any = jestConfigFor(defaults());
		const cases: [string, any, string, any][] = [
			["coverage", false, "collectCoverage", false],
			["verbose", false, "verbose", false],
			["environment", "node", "testEnvironment", "node"],
			["roots", ["./spec", "./more"], "roots", ["./spec", "./more"]],
			["moduleDirectories", ["node_modules"], "moduleDirectories", ["node_modules"]],
			["setupFiles", ["conf/jest.setup.cjs"], "setupFilesAfterEnv", [TOOL_SETUP_FILE, path.join(PACKAGE_ROOT, "conf/jest.setup.cjs")]]
		];

		for (const [property, value, option, expected] of cases) {
			const section: any = defaults();
			section[property] = value;

			expect(jestConfigFor(section)).toEqual({ ...base, [option]: expected });
		}
	});

	test("null roots and module directories follow moved common directories", () => {
		const moved: TestDirectories = {
			srcPath: path.join(PACKAGE_ROOT, "source"),
			testPath: path.join(PACKAGE_ROOT, "spec", "unit"),
			distPath: path.join(PACKAGE_ROOT, "out")
		};
		const config = readTestConfig(defaults(), PACKAGE_ROOT, moved);

		expect(config.roots).toEqual(["./spec/unit"]);
		expect(config.moduleDirectories).toEqual(["./out", "./source", "./node_modules"]);
	});

	test("invalid values fail with the property named", () => {
		const cases: [string, unknown, string][] = [
			["coverage", "yes", "test.coverage must be a boolean"],
			["verbose", null, "test.verbose must be a boolean"],
			["environment", "deno", "test.environment must be one of: jsdom, node"],
			["setupFiles", "test/setup.ts", "test.setupFiles must be an array of non-empty strings"],
			["setupFiles", [""], "test.setupFiles must be an array of non-empty strings"],
			["roots", "./test", "test.roots must be null or an array of non-empty strings"],
			["moduleDirectories", [1], "test.moduleDirectories must be null or an array of non-empty strings"],
			["setupFiles", ["test/missing.ts"], "test.setupFiles entry \"test/missing.ts\" does not exist"]
		];

		for (const [property, value, message] of cases) {
			const section: any = defaults();
			section[property] = value;

			expect(() => readTestConfig(section, PACKAGE_ROOT, DIRECTORIES)).toThrow(message);
		}
	});

});
