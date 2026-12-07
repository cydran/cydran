import SimpleMap from "../SimpleMap.js";
import { requireNotNull } from "../Utils.js";
import { InitValues } from "./InitValues.js";

/** Whether a planned field or file is new, already as planned, or would replace something that is there. */
type ChangeStatus = "add" | "same" | "replace";

/** A field of package.json init sets, given as its path (["scripts", "test"]). */
interface FieldChange {

	path: string[];

	value: unknown;

	/** The value there now, or undefined. */
	existing: unknown;

	status: ChangeStatus;

}

interface FileChange {

	path: string;

	content: string;

	/** The content there now, or null. */
	existing: string;

	status: ChangeStatus;

}

/** A file the owner has to fill in, and what belongs in it. */
interface Stub {

	path: string;

	what: string;

}

interface InitPlan {

	fields: FieldChange[];

	files: FileChange[];

	stubs: Stub[];

}

const TOOL_NAME: string = "@cydran/build";

const SCRIPTS: string[] = ["validate", "fix", "format", "build", "clean", "test", "docs"];

const HEADER_FILE: string = "conf/source-file-header.txt";

const BANNER_FILE: string = "conf/banner.txt";

function statusOf(value: unknown, existing: unknown): ChangeStatus {
	let status: ChangeStatus = null;

	if (existing === undefined || existing === null) {
		status = "add";
	} else if (JSON.stringify(existing) === JSON.stringify(value)) {
		status = "same";
	} else {
		status = "replace";
	}

	return status;
}

function valueAt(target: any, path: string[]): unknown {
	let current: any = target;

	for (const key of path) {
		current = current !== null && typeof current === "object" && Object.prototype.hasOwnProperty.call(current, key) ? current[key] : undefined;
	}

	return current;
}

function field(existingPackage: any, path: string[], value: unknown): FieldChange {
	const existing: unknown = existingPackage === null ? undefined : valueAt(existingPackage, path);

	return { path: path, value: value, existing: existing, status: statusOf(value, existing) };
}

function file(existingFiles: SimpleMap<string>, path: string, content: string): FileChange {
	const existing: string = Object.prototype.hasOwnProperty.call(existingFiles, path) ? existingFiles[path] : null;

	return { path: path, content: content, existing: existing, status: statusOf(content, existing) };
}

function packageFields(values: InitValues, existingPackage: any, toolVersion: string): FieldChange[] {
	const fields: FieldChange[] = [];
	const picked: (section: string) => boolean = (section) => values.sections.indexOf(section) !== -1;

	if (existingPackage === null) {
		fields.push(field(existingPackage, ["name"], values.name));
		fields.push(field(existingPackage, ["version"], values.packageVersion));
		fields.push(field(existingPackage, ["description"], values.description));
		fields.push(field(existingPackage, ["author"], values.author));
		fields.push(field(existingPackage, ["license"], values.license));
	}

	if (picked("build")) {
		const bundle: string = values.bundleName;
		fields.push(field(existingPackage, ["main"], `dist/${bundle}.js`));
		fields.push(field(existingPackage, ["module"], `./dist/${bundle}.mjs`));
		fields.push(field(existingPackage, ["typings"], `dist/${bundle}.d.ts`));
		fields.push(
			field(existingPackage, ["exports"], {
				".": {
					types: `./dist/${bundle}.d.ts`,
					import: `./dist/${bundle}.mjs`,
					require: `./dist/${bundle}.js`,
					default: `./dist/${bundle}.js`
				},
				"./dist/*": "./dist/*",
				"./package.json": "./package.json"
			})
		);
		fields.push(field(existingPackage, ["files"], ["dist/"]));
	}

	for (const script of SCRIPTS) {
		fields.push(field(existingPackage, ["scripts", script], `npx ${TOOL_NAME} ${script}`));
	}

	fields.push(field(existingPackage, ["devDependencies", TOOL_NAME], toolVersion));

	for (const section of values.sections) {
		fields.push(field(existingPackage, ["cydran-build", section, "active"], true));
	}

	if (picked("build")) {
		fields.push(field(existingPackage, ["cydran-build", "build", "name"], values.bundleName));

		if (values.platform !== "browser") {
			fields.push(field(existingPackage, ["cydran-build", "build", "platform"], values.platform));
		}
	}

	if (picked("banner")) {
		fields.push(field(existingPackage, ["cydran-build", "banner", "source"], BANNER_FILE));
	}

	return fields;
}

function headerText(license: string): string {
	return [
		"/*",
		" * Copyright (c) ${year} <copyright holder: replace this line>",
		` * SPDX-License-Identifier: ${license}`,
		" *",
		" * <Replace this header with your project's own, then run \"npm run fix\" to update the source files.>",
		" */",
		"",
		""
	].join("\n");
}

function indexText(values: InitValues, year: number): string {
	const header: string = values.sections.indexOf("source-headers") === -1 ? "" : headerText(values.license).replace("${year}", String(year));

	return [
		`${header}/**`,
		" * Returns a greeting. Replace this with the package's code.",
		" */",
		"function hello(name: string): string {",
		"\treturn `Hello, ${name}`;",
		"}",
		"",
		"export { hello };",
		""
	].join("\n");
}

function testText(values: InitValues, year: number): string {
	const header: string = values.sections.indexOf("source-headers") === -1 ? "" : headerText(values.license).replace("${year}", String(year));

	return [
		`${header}import { hello } from "../src/index";`,
		"",
		'describe("hello", () => {',
		'\ttest("greets by name", () => {',
		'\t\texpect(hello("world")).toBe("Hello, world");',
		"\t});",
		"});",
		""
	].join("\n");
}

function readmeText(values: InitValues): string {
	const lines: string[] = [`# ${values.name}`, ""];

	if (values.description.length > 0) {
		lines.push(values.description, "");
	}

	return lines.join("\n");
}

function tsconfigText(values: InitValues): string {
	const tsconfig: any = {
		compilerOptions: {
			module: "commonjs",
			target: "ES2020",
			moduleResolution: "Node",
			esModuleInterop: true,
			strict: true,
			declaration: true,
			sourceMap: true,
			resolveJsonModule: true,
			newLine: "lf",
			outDir: "./dist/src/",
			baseUrl: "./src",
			lib: values.platform === "node" ? ["ES2021"] : ["ES2021", "DOM"],
			typeRoots: ["./node_modules/@types"]
		},
		include: ["./src/**/*"]
	};

	return JSON.stringify(tsconfig, null, "\t") + "\n";
}

function projectFiles(values: InitValues, existingFiles: SimpleMap<string>, year: number): FileChange[] {
	const files: FileChange[] = [];
	const picked: (section: string) => boolean = (section) => values.sections.indexOf(section) !== -1;

	files.push(file(existingFiles, "tsconfig.json", tsconfigText(values)));
	files.push(file(existingFiles, "src/index.ts", indexText(values, year)));
	files.push(file(existingFiles, "test/index.spec.ts", testText(values, year)));
	files.push(file(existingFiles, "README.md", readmeText(values)));
	files.push(file(existingFiles, ".gitignore", ["node_modules/", "dist/", "target/", "coverage/", "docs/", "*.tgz", ""].join("\n")));
	files.push(
		file(existingFiles, "LICENSE", `<Replace this file with the full text of the ${values.license} license, including your copyright line.>\n`)
	);

	if (picked("source-headers")) {
		files.push(file(existingFiles, HEADER_FILE, headerText(values.license)));
	}

	if (picked("banner")) {
		files.push(
			file(
				existingFiles,
				BANNER_FILE,
				[
					"<package name and home page: replace this line>",
					"Copyright (c) ${year} <copyright holder: replace this line>",
					`SPDX-License-Identifier: ${values.license}`,
					""
				].join("\n")
			)
		);
	}

	return files;
}

function stubsOf(values: InitValues): Stub[] {
	const stubs: Stub[] = [{ path: "LICENSE", what: `the full text of the ${values.license} license with your copyright line` }];

	if (values.sections.indexOf("source-headers") !== -1) {
		stubs.push({
			path: HEADER_FILE,
			what: 'the comment every source file starts with (${year} is filled in); then run "npm run fix"'
		});
	}

	if (values.sections.indexOf("banner") !== -1) {
		stubs.push({ path: BANNER_FILE, what: "the notice put at the top of each bundle (${year} is filled in at build time)" });
	}

	return stubs;
}

/**
 * Works out what init would write: the package.json fields and the files, each marked as added, already as planned,
 * or replacing what is there, and the stub files the owner has to fill in.
 *
 * @param values - the answers
 * @param existingPackage - the package.json there now, or null
 * @param existingFiles - the content of each planned file that exists, by path
 * @param toolVersion - the version of @cydran/build that is running
 * @param year - the current year, for the generated source header
 */
function createPlan(values: InitValues, existingPackage: any, existingFiles: SimpleMap<string>, toolVersion: string, year: number): InitPlan {
	requireNotNull(values, "values");
	requireNotNull(existingFiles, "existingFiles");
	requireNotNull(toolVersion, "toolVersion");
	requireNotNull(year, "year");

	const existing: any = existingPackage === undefined ? null : existingPackage;

	return {
		fields: packageFields(values, existing, toolVersion),
		files: projectFiles(values, existingFiles, year),
		stubs: stubsOf(values)
	};
}

/** The paths of the files init may write, so their current content can be read for the plan. */
function plannedFilePaths(): string[] {
	return ["tsconfig.json", "src/index.ts", "test/index.spec.ts", "README.md", ".gitignore", "LICENSE", HEADER_FILE, BANNER_FILE];
}

/**
 * The package.json after applying the plan: added fields always, replacing fields only when accepted. Fields keep the
 * existing order; new ones are appended in plan order.
 */
function applyFields(existingPackage: any, fields: FieldChange[], accepted: (change: FieldChange) => boolean): any {
	requireNotNull(fields, "fields");
	requireNotNull(accepted, "accepted");

	const result: any = existingPackage === null || existingPackage === undefined ? {} : structuredClone(existingPackage);

	for (const change of fields) {
		if (change.status === "add" || (change.status === "replace" && accepted(change))) {
			let target: any = result;

			for (const key of change.path.slice(0, -1)) {
				if (target[key] === null || typeof target[key] !== "object" || Array.isArray(target[key])) {
					target[key] = {};
				}

				target = target[key];
			}

			target[change.path[change.path.length - 1]] = change.value;
		}
	}

	return result;
}

export { ChangeStatus, FieldChange, FileChange, Stub, InitPlan, createPlan, applyFields, plannedFilePaths };
