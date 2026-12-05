import fs from "fs";
import path from "path";
import { requireNotNull } from "../Utils.js";

const SECTION_NAME: string = "test";

const ENVIRONMENTS: string[] = ["jsdom", "node"];

const COVERAGE_DIRECTORY: string = "coverage";

const TEST_MATCH: string[] = ["**/?(*.)+(spec|test).[tj]s?(x)"];

type TestEnvironment = "jsdom" | "node";

interface TestConfig {

	coverage: boolean;

	setupFiles: string[];

	verbose: boolean;

	environment: TestEnvironment;

	roots: string[];

	moduleDirectories: string[];

}

interface TestDirectories {

	srcPath: string;

	testPath: string;

	distPath: string;

}

function isNonEmptyStringArray(value: unknown): boolean {
	return Array.isArray(value) && value.every((item: unknown) => typeof item === "string" && item.length > 0);
}

function isNullOrNonEmptyStringArray(value: unknown): boolean {
	return value === null || value === undefined || isNonEmptyStringArray(value);
}

/** A directory as Jest is given it today: relative to the package root, starting with "./", with "/" separators. */
function toRelativeDirectory(packageRoot: string, directory: string): string {
	return "./" + path.relative(packageRoot, directory).split(path.sep).join("/");
}

/**
 * Validates the test section and resolves its defaults. A null roots means the common test directory; a null
 * moduleDirectories means the common output and source directories and node_modules.
 */
function readTestConfig(raw: any, packageRoot: string, directories: TestDirectories): TestConfig {
	requireNotNull(raw, "raw");
	requireNotNull(packageRoot, "packageRoot");
	requireNotNull(directories, "directories");

	if (typeof raw["coverage"] !== "boolean") {
		throw new Error(`${SECTION_NAME}.coverage must be a boolean`);
	}

	if (!isNonEmptyStringArray(raw["setupFiles"])) {
		throw new Error(`${SECTION_NAME}.setupFiles must be an array of non-empty strings`);
	}

	if (typeof raw["verbose"] !== "boolean") {
		throw new Error(`${SECTION_NAME}.verbose must be a boolean`);
	}

	if (typeof raw["environment"] !== "string" || !ENVIRONMENTS.includes(raw["environment"])) {
		throw new Error(`${SECTION_NAME}.environment must be one of: ${ENVIRONMENTS.join(", ")}`);
	}

	if (!isNullOrNonEmptyStringArray(raw["roots"])) {
		throw new Error(`${SECTION_NAME}.roots must be null or an array of non-empty strings`);
	}

	if (!isNullOrNonEmptyStringArray(raw["moduleDirectories"])) {
		throw new Error(`${SECTION_NAME}.moduleDirectories must be null or an array of non-empty strings`);
	}

	for (const entry of raw["setupFiles"] as string[]) {
		if (!fs.existsSync(path.resolve(packageRoot, entry))) {
			throw new Error(`${SECTION_NAME}.setupFiles entry "${entry}" does not exist`);
		}
	}

	const roots: string[] = (raw["roots"] === null || raw["roots"] === undefined)
		? [toRelativeDirectory(packageRoot, directories.testPath)]
		: raw["roots"];

	const moduleDirectories: string[] = (raw["moduleDirectories"] === null || raw["moduleDirectories"] === undefined)
		? [toRelativeDirectory(packageRoot, directories.distPath), toRelativeDirectory(packageRoot, directories.srcPath), "./node_modules"]
		: raw["moduleDirectories"];

	return {
		coverage: raw["coverage"],
		setupFiles: raw["setupFiles"],
		verbose: raw["verbose"],
		environment: raw["environment"] as TestEnvironment,
		roots: roots,
		moduleDirectories: moduleDirectories
	};
}

/** The Jest configuration for a package: the tool's setup file first, then the package's own. */
function createJestConfig(testConfig: TestConfig, packageRoot: string, toolSetupFile: string, tsJestPath: string, tsconfigPath: string): any {
	requireNotNull(testConfig, "testConfig");
	requireNotNull(packageRoot, "packageRoot");
	requireNotNull(toolSetupFile, "toolSetupFile");
	requireNotNull(tsJestPath, "tsJestPath");
	requireNotNull(tsconfigPath, "tsconfigPath");

	const setupFiles: string[] = [toolSetupFile].concat(testConfig.setupFiles.map((entry: string) => path.resolve(packageRoot, entry)));

	return {
		clearMocks: true,
		collectCoverage: testConfig.coverage,
		coverageDirectory: COVERAGE_DIRECTORY,
		rootDir: packageRoot,
		roots: testConfig.roots,
		moduleDirectories: testConfig.moduleDirectories,
		passWithNoTests: true,
		testMatch: TEST_MATCH,
		verbose: testConfig.verbose,
		testEnvironment: testConfig.environment,
		setupFilesAfterEnv: setupFiles,
		transform: {
			"^.+\\.tsx?$": [tsJestPath, { tsconfig: tsconfigPath }]
		}
	};
}

export { SECTION_NAME, TestConfig, TestDirectories, readTestConfig, createJestConfig };
