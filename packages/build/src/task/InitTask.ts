import fs from "fs";
import path from "path";
import { spawnSync, SpawnSyncReturns } from "child_process";
import AbstractTask from "./AbstractTask.js";
import SimpleMap from "../SimpleMap.js";
import { YES_OPTION, confirm } from "../Confirm.js";
import { loadJson } from "../Utils.js";
import { FieldChange, FileChange, InitPlan, Stub, applyFields, createPlan, plannedFilePaths } from "../init/InitPlan.js";
import {
	InitValues,
	SECTIONS,
	PLATFORMS,
	checkBundleName,
	checkName,
	checkPackageVersion,
	checkPlatform,
	checkSections,
	defaultBundleName,
	defaultName,
	parseSections
} from "../init/InitValues.js";
import { Prompter, createPrompter } from "../init/Prompts.js";

const VALUE_OPTIONS: string[] = ["name", "package-version", "description", "author", "license", "sections", "bundle-name", "platform"];

const DEFAULT_VERSION: string = "1.0.0";

const DEFAULT_LICENSE: string = "MIT";

const DEFAULT_PLATFORM: string = "browser";

const MARKERS: SimpleMap<string> = { add: "+", same: "=", replace: "~" };

/** How init gets one value: the option that gives it, its default, a check, and the question asked otherwise. */
interface ValueSource {

	option: string;

	defaultValue: string;

	check: (value: string) => string;

	question: string;

}

function noCheck(): string {
	return null;
}

function describeValue(value: unknown): string {
	return JSON.stringify(value);
}

/**
 * Sets up the current directory as a package built with @cydran/build: package.json (created if missing), the tool,
 * its scripts and configuration, and the files the package needs. Like help, it prints only its own output.
 */
class InitTask extends AbstractTask<any> {

	private prompter: Prompter;

	constructor() {
		super("Init");
		this.prompter = null;
	}

	public getDescription(): string {
		return "Set up this directory as a package built with @cydran/build (creates package.json if missing)";
	}

	public getSupportedOptions(): string[] {
		return [YES_OPTION];
	}

	public getValueOptions(): string[] {
		return VALUE_OPTIONS;
	}

	public async run(): Promise<void> {
		await this.execute();
	}

	public async execute(): Promise<void> {
		const yes: boolean = this.getConfig().getOptions().has(YES_OPTION);
		const root: string = this.getConfig().getEnvironment().getRootPath();
		const existingPackage: any = this.getConfig().getPackageJson();

		this.checkGivenValues();

		if (!yes && !process.stdin.isTTY) {
			throw new Error("No changes made: init requires an interactive terminal or --yes.");
		} else {
			const values: InitValues = await this.collectValues(root, existingPackage, yes);
			const plan: InitPlan = createPlan(values, existingPackage, this.readExistingFiles(root), this.getToolVersion(), new Date().getFullYear());

			this.printPlan(plan);

			if (await confirm("init", "init will make the changes listed above.", yes)) {
				await this.write(root, existingPackage, plan, yes);
				const installed: boolean = await this.offerInstall(root, yes);
				this.printFollowUp(plan.stubs);

				if (!installed) {
					throw new Error('npm install failed. Run "npm install" again before using the package.');
				}
			}
		}
	}

	private getPrompter(): Prompter {
		if (this.prompter === null) {
			this.prompter = createPrompter();
		}

		return this.prompter;
	}

	/** Fails, naming the option, when a value given as an option is invalid. Nothing has been written yet. */
	private checkGivenValues(): void {
		const sources: ValueSource[] = this.sources(null, null);

		for (const source of sources) {
			const value: string = this.getConfig().getOptions().getValue(source.option);
			const error: string = value === null ? null : source.check(value);

			if (error !== null) {
				throw new Error(`--${source.option}: ${error}`);
			}
		}
	}

	private sources(name: string, directoryName: string): ValueSource[] {
		return [
			{
				option: "name",
				defaultValue: directoryName === null ? null : defaultName(directoryName),
				check: checkName,
				question: "Package name"
			},
			{ option: "package-version", defaultValue: DEFAULT_VERSION, check: checkPackageVersion, question: "Version" },
			{ option: "description", defaultValue: "", check: noCheck, question: "Description" },
			{ option: "author", defaultValue: "", check: noCheck, question: "Author" },
			{ option: "license", defaultValue: DEFAULT_LICENSE, check: noCheck, question: "License" },
			{
				option: "sections",
				defaultValue: SECTIONS.join(","),
				check: (value: string) => checkSections(parseSections(value)),
				question: "Configuration sections"
			},
			{ option: "bundle-name", defaultValue: defaultBundleName(name), check: checkBundleName, question: "Bundle name" },
			{ option: "platform", defaultValue: DEFAULT_PLATFORM, check: checkPlatform, question: "Platform" }
		];
	}

	/** The option's value if given, else its default with --yes (failing when there is none), else the answer asked for. */
	private async resolve(source: ValueSource, yes: boolean): Promise<string> {
		const given: string = this.getConfig().getOptions().getValue(source.option);
		let value: string = null;

		if (given !== null) {
			value = given;
		} else if (yes && source.defaultValue === null) {
			throw new Error(`--${source.option} must be given: it has no default (init was run with --yes)`);
		} else if (yes) {
			value = source.defaultValue;
		} else if (source.option === "sections") {
			const choices = SECTIONS.map((section) => ({ name: section, value: section }));
			value = (await this.getPrompter().chooseMany("Configuration sections to turn on", choices, SECTIONS)).join(",");
		} else if (source.option === "platform") {
			const choices = PLATFORMS.map((platform) => ({ name: platform, value: platform }));
			value = await this.getPrompter().choose("Platform the bundles are built for", choices, source.defaultValue);
		} else {
			value = await this.getPrompter().text(source.question, source.defaultValue, source.check);
		}

		return value;
	}

	private async collectValues(root: string, existingPackage: any, yes: boolean): Promise<InitValues> {
		const directoryName: string = path.basename(root);
		const fresh: boolean = existingPackage === null;
		const byOption: SimpleMap<string> = {};

		for (const source of this.sources(null, directoryName).slice(0, 5)) {
			const existing: unknown = fresh ? undefined : existingPackage[source.option === "package-version" ? "version" : source.option];
			byOption[source.option] = fresh ? await this.resolve(source, yes) : typeof existing === "string" ? existing : source.defaultValue;
		}

		if (!fresh && checkName(byOption["name"]) !== null) {
			throw new Error(`package.json has no valid name; give it one first (${checkName(byOption["name"])})`);
		}

		const sections: string[] = parseSections(await this.resolve(this.sources(null, directoryName)[5], yes));
		const buildSources: ValueSource[] = this.sources(byOption["name"], directoryName).slice(6);
		const bundleName: string = sections.indexOf("build") === -1 ? null : await this.resolve(buildSources[0], yes);
		const platform: string = sections.indexOf("build") === -1 ? DEFAULT_PLATFORM : await this.resolve(buildSources[1], yes);

		return {
			name: byOption["name"],
			packageVersion: byOption["package-version"],
			description: byOption["description"],
			author: byOption["author"],
			license: byOption["license"],
			sections: sections,
			bundleName: bundleName,
			platform: platform
		};
	}

	private readExistingFiles(root: string): SimpleMap<string> {
		const files: SimpleMap<string> = {};

		for (const relative of plannedFilePaths()) {
			const absolute: string = path.join(root, relative);

			if (fs.existsSync(absolute)) {
				files[relative] = fs.readFileSync(absolute, "utf8");
			}
		}

		return files;
	}

	private getToolVersion(): string {
		const toolPackage: any = loadJson(path.join(this.getConfig().getEnvironment().getAppRootPath(), "package.json"));

		return toolPackage["version"];
	}

	private printPlan(plan: InitPlan): void {
		this.print("package.json (+ added, = already set, ~ would replace the current value):");

		for (const change of plan.fields) {
			const current: string = change.status === "replace" ? ` (now ${describeValue(change.existing)})` : "";
			this.print(`  ${MARKERS[change.status]} ${change.path.join(".")}: ${describeValue(change.value)}${current}`);
		}

		this.print("");
		this.print("Files:");

		for (const change of plan.files) {
			this.print(`  ${MARKERS[change.status]} ${change.path}${change.status === "replace" ? " (exists, would be replaced)" : ""}`);
		}

		this.print("");
		this.print("To fill in yourself afterwards (written as placeholders):");

		for (const stub of plan.stubs) {
			this.print(`  ${stub.path}: ${stub.what}`);
		}
	}

	/** Asks about each replacement (with --yes, existing values and files are kept). */
	private async accepts(description: string, yes: boolean): Promise<boolean> {
		let accepted: boolean = false;

		if (yes) {
			this.print(`Kept ${description} (--yes keeps existing values)`);
		} else {
			accepted = await this.getPrompter().yesNo(`Replace ${description}?`, false);
		}

		return accepted;
	}

	private async write(root: string, existingPackage: any, plan: InitPlan, yes: boolean): Promise<void> {
		const acceptedFields: FieldChange[] = [];

		for (const change of plan.fields.filter((candidate) => candidate.status === "replace")) {
			if (await this.accepts(`${change.path.join(".")} (now ${describeValue(change.existing)})`, yes)) {
				acceptedFields.push(change);
			}
		}

		const packageJson: any = applyFields(existingPackage, plan.fields, (change) => acceptedFields.indexOf(change) !== -1);
		fs.writeFileSync(path.join(root, "package.json"), JSON.stringify(packageJson, null, this.indentOf(root)) + "\n");
		this.print("Wrote package.json");

		for (const change of plan.files) {
			if (change.status === "add" || (change.status === "replace" && (await this.accepts(change.path, yes)))) {
				this.writeFile(root, change);
			}
		}
	}

	private writeFile(root: string, change: FileChange): void {
		const absolute: string = path.join(root, change.path);
		fs.mkdirSync(path.dirname(absolute), { recursive: true });
		fs.writeFileSync(absolute, change.content);
		this.print(`Wrote ${change.path}`);
	}

	/** The indentation of the existing package.json (a tab or spaces), or two spaces as npm writes it. */
	private indentOf(root: string): string {
		const packagePath: string = path.join(root, "package.json");
		const text: string = fs.existsSync(packagePath) ? fs.readFileSync(packagePath, "utf8") : "";
		const match: RegExpMatchArray = text.match(/^\{\r?\n([ \t]+)/);

		return match === null ? "  " : match[1];
	}

	/** Runs npm install if wanted; false only when it ran and failed. */
	private async offerInstall(root: string, yes: boolean): Promise<boolean> {
		const install: boolean = yes ? true : await this.getPrompter().yesNo("Run npm install now?", true);
		let succeeded: boolean = true;

		if (install) {
			this.print("Running npm install");
			const result: SpawnSyncReturns<Buffer> = spawnSync("npm", ["install"], { cwd: root, stdio: "inherit", shell: process.platform === "win32" });
			succeeded = result.status === 0;
		} else {
			this.print('npm install was not run. Run "npm install" before using the package.');
		}

		return succeeded;
	}

	private printFollowUp(stubs: Stub[]): void {
		this.print("");
		this.print("Done. Still to do by you: these files were written as placeholders. Fill them in:");

		for (const stub of stubs) {
			this.print(`  ${stub.path}: ${stub.what}`);
		}
	}

}

export default InitTask;
