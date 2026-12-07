import SimpleMap from "./SimpleMap.js";

/** The descriptions of every task option, shown by the help task. Each option a task supports needs one. */
const OPTION_DESCRIPTIONS: SimpleMap<string> = {
	"yes": "Make the changes without asking first",
	"name": "The package name (asked for if not given; defaults to the directory name if npm accepts it)",
	"package-version": "The package version (default 1.0.0)",
	"description": "The package description (default empty)",
	"author": "The package author (default empty)",
	"license": "The package license (default MIT)",
	"sections": "The configuration sections to turn on, comma-separated: build, format, source-headers, unit-tests, banner (default all; empty for none)",
	"bundle-name": "The bundle file and global name, when build is turned on (default: the package name without scope and punctuation)",
	"platform": "The platform the bundles are built for, when build is turned on: browser or node (default browser)"
};

export default OPTION_DESCRIPTIONS;
