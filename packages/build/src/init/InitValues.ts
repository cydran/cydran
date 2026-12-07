import { requireNotNull } from "../Utils.js";

/** The configuration sections init can turn on, in the order they are offered. */
const SECTIONS: string[] = ["build", "format", "source-headers", "unit-tests", "banner"];

const PLATFORMS: string[] = ["browser", "node"];

/** npm's rule for the name of a new package: lowercase, URL-safe, optionally scoped, at most 214 characters. */
const PACKAGE_NAME_PATTERN: RegExp = /^(?:@[a-z0-9-*~][a-z0-9-*._~]*\/)?[a-z0-9-~][a-z0-9-._~]*$/;

const MAX_PACKAGE_NAME_LENGTH: number = 214;

/** A name usable as a JavaScript global (the UMD bundle assigns it) and as a file name. */
const BUNDLE_NAME_PATTERN: RegExp = /^[A-Za-z_$][A-Za-z0-9_$]*$/;

/** Everything init needs to know. */
interface InitValues {

	name: string;

	packageVersion: string;

	description: string;

	author: string;

	license: string;

	sections: string[];

	bundleName: string;

	platform: string;

}

function isPackageName(name: string): boolean {
	return name !== null && name.length <= MAX_PACKAGE_NAME_LENGTH && PACKAGE_NAME_PATTERN.test(name);
}

/** The default package name: the directory name when npm accepts it, else null (no default). */
function defaultName(directoryName: string): string {
	requireNotNull(directoryName, "directoryName");

	return isPackageName(directoryName) ? directoryName : null;
}

/** The default bundle name: the package name without its scope and without characters a global name can't have. */
function defaultBundleName(name: string): string {
	const unscoped: string = name === null ? "" : name.substring(name.indexOf("/") + 1);
	const cleaned: string = unscoped.replace(/[^A-Za-z0-9_$]/g, "");

	return BUNDLE_NAME_PATTERN.test(cleaned) ? cleaned : null;
}

/** The error for a package name, or null when npm accepts it. */
function checkName(name: string): string {
	return isPackageName(name) ? null : `"${name}" is not a valid npm package name (lowercase letters, digits, "-", ".", "_" and "~", optionally @scope/)`;
}

function checkBundleName(name: string): string {
	return BUNDLE_NAME_PATTERN.test(name) ? null : `"${name}" is not a valid bundle name (letters, digits, "_" and "$", not starting with a digit)`;
}

function checkPlatform(platform: string): string {
	return PLATFORMS.indexOf(platform) !== -1 ? null : `"${platform}" is not a platform (${PLATFORMS.join(", ")})`;
}

function checkPackageVersion(version: string): string {
	return /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/.test(version) ? null : `"${version}" is not a version (x.y.z)`;
}

/** Splits a comma-separated list of sections; empty entries are ignored. */
function parseSections(text: string): string[] {
	requireNotNull(text, "text");

	return text
		.split(",")
		.map((section) => section.trim())
		.filter((section) => section.length > 0);
}

function checkSections(sections: string[]): string {
	const unknown: string[] = sections.filter((section) => SECTIONS.indexOf(section) === -1);

	return unknown.length === 0 ? null : `unknown section ${unknown.join(", ")} (sections: ${SECTIONS.join(", ")})`;
}

export {
	InitValues,
	SECTIONS,
	PLATFORMS,
	defaultName,
	defaultBundleName,
	checkName,
	checkBundleName,
	checkPlatform,
	checkPackageVersion,
	checkSections,
	parseSections
};
