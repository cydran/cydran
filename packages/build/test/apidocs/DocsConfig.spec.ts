import fs from "fs";
import os from "os";
import path from "path";
import { readDocsConfig, createTypedocOptions, DocsDirectories } from "../../src/apidocs/DocsConfig.js";

const PACKAGE_ROOT: string = fs.mkdtempSync(path.join(os.tmpdir(), "docs-config-"));

const DIRECTORIES: DocsDirectories = {
	srcPath: path.join(PACKAGE_ROOT, "src"),
	testPath: path.join(PACKAGE_ROOT, "test"),
	distPath: path.join(PACKAGE_ROOT, "dist"),
	workPath: path.join(PACKAGE_ROOT, "target")
};

function defaults(): any {
	return {
		out: "docs",
		entryPoint: null,
		name: null,
		readme: "README.md",
		exclude: ["./src/", "**/*+(index|.spec|.e2e).ts", "**/ObjectUtils.ts"]
	};
}

function optionsFor(section: any, packageName: string = "@cydran/cydran"): any {
	return createTypedocOptions(readDocsConfig(section, PACKAGE_ROOT, DIRECTORIES, packageName), PACKAGE_ROOT);
}

beforeAll(() => {
	fs.mkdirSync(path.join(PACKAGE_ROOT, "src", "other"), { recursive: true });
	fs.writeFileSync(path.join(PACKAGE_ROOT, "src", "index.ts"), "export const x: number = 1;\n");
	fs.writeFileSync(path.join(PACKAGE_ROOT, "src", "other", "main.ts"), "export const y: number = 2;\n");
	fs.writeFileSync(path.join(PACKAGE_ROOT, "README.md"), "# Readme\n");
	fs.writeFileSync(path.join(PACKAGE_ROOT, "GUIDE.md"), "# Guide\n");
});

afterAll(() => {
	fs.rmSync(PACKAGE_ROOT, { recursive: true, force: true });
});

describe("DocsConfig", () => {

	test("the default section gives the options of the previous typedoc.json files", () => {
		expect(optionsFor(defaults())).toEqual({
			entryPoints: [path.join(PACKAGE_ROOT, "src", "index.ts")],
			name: "cydran",
			readme: path.join(PACKAGE_ROOT, "README.md"),
			out: path.join(PACKAGE_ROOT, "docs"),
			tsconfig: path.join(PACKAGE_ROOT, "tsconfig.json"),
			exclude: ["./src/", "**/*+(index|.spec|.e2e).ts", "**/ObjectUtils.ts"],
			includeVersion: true,
			hideGenerator: true,
			disableSources: true,
			sort: ["source-order"],
			excludeProtected: true,
			excludeExternals: true,
			excludePrivate: true,
			categorizeByGroup: true
		});
	});

	test("each setting changes only its option", () => {
		const base: any = optionsFor(defaults());
		const cases: [string, unknown, string, unknown][] = [
			["out", "api/html", "out", path.join(PACKAGE_ROOT, "api", "html")],
			["entryPoint", "src/other/main.ts", "entryPoints", [path.join(PACKAGE_ROOT, "src", "other", "main.ts")]],
			["name", "Cydran API", "name", "Cydran API"],
			["readme", "GUIDE.md", "readme", path.join(PACKAGE_ROOT, "GUIDE.md")],
			["exclude", ["**/*.spec.ts"], "exclude", ["**/*.spec.ts"]]
		];

		for (const [property, value, option, expected] of cases) {
			const section: any = defaults();
			section[property] = value;

			expect(optionsFor(section)).toEqual({ ...base, [option]: expected });
		}
	});

	test("a null name is the package name without its scope", () => {
		expect(optionsFor(defaults(), "@cydran/testsupport").name).toEqual("testsupport");
		expect(optionsFor(defaults(), "plain-package").name).toEqual("plain-package");
	});

	test("invalid values fail with the property named", () => {
		const cases: [string, unknown, string][] = [
			["out", "", "docs.out must be a non-empty string"],
			["out", path.join(PACKAGE_ROOT, "docs"), "docs.out must be relative to the package root"],
			["out", ".", "docs.out must not be the package root"],
			["out", "../elsewhere", "docs.out must not lead outside the package root"],
			["out", "src", "docs.out must not be or contain the source directory (src)"],
			["out", "test", "docs.out must not be or contain the test directory (test)"],
			["out", "dist", "docs.out must not be or contain the output directory (dist)"],
			["out", "target", "docs.out must not be or contain the work directory (target)"],
			["out", "src/api", "docs.out must not be inside the source directory (src)"],
			["out", "test/out", "docs.out must not be inside the test directory (test)"],
			["entryPoint", 5, "docs.entryPoint must be null or a non-empty string"],
			["entryPoint", "src/missing.ts", "docs.entryPoint \"src/missing.ts\" does not exist"],
			["name", 5, "docs.name must be null or a non-empty string"],
			["readme", null, "docs.readme must be a non-empty string"],
			["readme", "MISSING.md", "docs.readme \"MISSING.md\" does not exist"],
			["exclude", "**/*.spec.ts", "docs.exclude must be an array of non-empty strings"]
		];

		for (const [property, value, message] of cases) {
			const section: any = defaults();
			section[property] = value;

			expect(() => readDocsConfig(section, PACKAGE_ROOT, DIRECTORIES, "@cydran/cydran")).toThrow(message);
		}
	});

	test("an output directory above a moved source directory is rejected", () => {
		const moved: DocsDirectories = { ...DIRECTORIES, srcPath: path.join(PACKAGE_ROOT, "lib", "src") };
		const section: any = defaults();
		section["out"] = "lib";
		section["entryPoint"] = "src/index.ts";

		expect(() => readDocsConfig(section, PACKAGE_ROOT, moved, "@cydran/cydran")).toThrow("docs.out must not be or contain the source directory (lib/src)");
	});

});
