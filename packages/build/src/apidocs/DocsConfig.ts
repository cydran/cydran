import fs from "fs";
import path from "path";
import { requireNotNull } from "../Utils.js";

const SECTION_NAME: string = "docs";

interface DocsConfig {

	out: string;

	entryPoint: string;

	name: string;

	readme: string;

	exclude: string[];

}

interface DocsDirectories {

	srcPath: string;

	testPath: string;

	distPath: string;

	workPath: string;

}

function isNonEmptyString(value: unknown): boolean {
	return typeof value === "string" && value.length > 0;
}

function isNullOrNonEmptyString(value: unknown): boolean {
	return value === null || value === undefined || isNonEmptyString(value);
}

function isNonEmptyStringArray(value: unknown): boolean {
	return Array.isArray(value) && value.every((item: unknown) => isNonEmptyString(item));
}

/** Whether target is directory itself or inside it. */
function isSameOrInside(directory: string, target: string): boolean {
	const relative: string = path.relative(directory, target);

	return relative === "" || (relative !== ".." && !relative.startsWith(".." + path.sep) && !path.isAbsolute(relative));
}

function toDisplayPath(packageRoot: string, target: string): string {
	return path.relative(packageRoot, target).split(path.sep).join("/");
}

/**
 * Validates the output directory. It is emptied on every run, so it must be inside the package, not the package root,
 * and must not be or contain the source, test, output or work directory. Generated files never go into the source or
 * test directory, so it must not be inside either of those.
 */
function checkOut(out: unknown, packageRoot: string, directories: DocsDirectories): void {
	if (!isNonEmptyString(out)) {
		throw new Error(`${SECTION_NAME}.out must be a non-empty string`);
	}

	const outPath: string = path.resolve(packageRoot, out as string);
	const protectedDirectories: [string, string][] = [
		["source", directories.srcPath],
		["test", directories.testPath],
		["output", directories.distPath],
		["work", directories.workPath]
	];
	const sourceDirectories: [string, string][] = [
		["source", directories.srcPath],
		["test", directories.testPath]
	];

	if (path.isAbsolute(out as string)) {
		throw new Error(`${SECTION_NAME}.out must be relative to the package root`);
	} else if (outPath === path.resolve(packageRoot)) {
		throw new Error(`${SECTION_NAME}.out must not be the package root`);
	} else if (!isSameOrInside(packageRoot, outPath)) {
		throw new Error(`${SECTION_NAME}.out must not lead outside the package root`);
	}

	for (const [label, directory] of protectedDirectories) {
		if (isSameOrInside(outPath, directory)) {
			throw new Error(`${SECTION_NAME}.out must not be or contain the ${label} directory (${toDisplayPath(packageRoot, directory)})`);
		}
	}

	for (const [label, directory] of sourceDirectories) {
		if (isSameOrInside(directory, outPath)) {
			throw new Error(`${SECTION_NAME}.out must not be inside the ${label} directory (${toDisplayPath(packageRoot, directory)})`);
		}
	}
}

/**
 * Validates the docs section and resolves its defaults: a null entryPoint means index.ts in the source directory, and a
 * null name means the package name without its scope. Paths in the result are absolute.
 */
function readDocsConfig(raw: any, packageRoot: string, directories: DocsDirectories, packageName: string): DocsConfig {
	requireNotNull(raw, "raw");
	requireNotNull(packageRoot, "packageRoot");
	requireNotNull(directories, "directories");
	requireNotNull(packageName, "packageName");

	checkOut(raw["out"], packageRoot, directories);

	if (!isNullOrNonEmptyString(raw["entryPoint"])) {
		throw new Error(`${SECTION_NAME}.entryPoint must be null or a non-empty string`);
	}

	if (!isNullOrNonEmptyString(raw["name"])) {
		throw new Error(`${SECTION_NAME}.name must be null or a non-empty string`);
	}

	if (!isNonEmptyString(raw["readme"])) {
		throw new Error(`${SECTION_NAME}.readme must be a non-empty string`);
	}

	if (!isNonEmptyStringArray(raw["exclude"])) {
		throw new Error(`${SECTION_NAME}.exclude must be an array of non-empty strings`);
	}

	const entryPoint: string = (raw["entryPoint"] === null || raw["entryPoint"] === undefined)
		? path.join(directories.srcPath, "index.ts")
		: path.resolve(packageRoot, raw["entryPoint"]);

	if (!fs.existsSync(entryPoint)) {
		throw new Error(`${SECTION_NAME}.entryPoint "${toDisplayPath(packageRoot, entryPoint)}" does not exist`);
	}

	const readme: string = path.resolve(packageRoot, raw["readme"]);

	if (!fs.existsSync(readme)) {
		throw new Error(`${SECTION_NAME}.readme "${raw["readme"]}" does not exist`);
	}

	const name: string = (raw["name"] === null || raw["name"] === undefined) ? packageName.replace(/^@[^/]+\//, "") : raw["name"];

	return {
		out: path.resolve(packageRoot, raw["out"]),
		entryPoint: entryPoint,
		name: name,
		readme: readme,
		exclude: raw["exclude"]
	};
}

/** The options passed to typedoc. Besides the docs settings, they are fixed. */
function createTypedocOptions(docsConfig: DocsConfig, packageRoot: string): any {
	requireNotNull(docsConfig, "docsConfig");
	requireNotNull(packageRoot, "packageRoot");

	return {
		entryPoints: [docsConfig.entryPoint],
		name: docsConfig.name,
		readme: docsConfig.readme,
		out: docsConfig.out,
		tsconfig: path.join(packageRoot, "tsconfig.json"),
		exclude: docsConfig.exclude,
		includeVersion: true,
		hideGenerator: true,
		disableSources: true,
		sort: ["source-order"],
		excludeProtected: true,
		excludeExternals: true,
		excludePrivate: true,
		categorizeByGroup: true
	};
}

export { SECTION_NAME, DocsConfig, DocsDirectories, readDocsConfig, createTypedocOptions };
