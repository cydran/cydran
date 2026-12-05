import SimpleMap from "../SimpleMap.js";

/** One line for each section of default-config.json, shown by the help task. */
const SECTION_DESCRIPTIONS: SimpleMap<string> = {
	"banner": "Copyright banner: whether it is added, its source file and the files it is added to",
	"build": "Library build: whether it runs, bundle name, target, platform, external dependencies and globals",
	"clean": "Paths the clean task removes",
	"common": "Source, test, output and work directories",
	"docs": "API documentation: output directory, entry point, title, readme and excluded files",
	"eslint-rules": "ESLint rules, added to the default rules",
	"format": "Source formatting: whether it is checked, the files, line width, indentation, quotes and spacing",
	"help": "No settings",
	"lint-package-json-rules": "package.json lint rules, added to the default rules",
	"source-headers": "Source file headers: whether they are checked, the files and the header file",
	"test": "Unit tests: coverage, setup files, per-test output, test environment, test roots and module directories",
	"unit-tests": "Unit test check: whether it runs, the files and whether gaps fail validation",
	"validate": "No settings"
};

export default SECTION_DESCRIPTIONS;
