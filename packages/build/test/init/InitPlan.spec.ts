import { InitValues, SECTIONS } from "../../src/init/InitValues.js";
import { FieldChange, InitPlan, applyFields, createPlan } from "../../src/init/InitPlan.js";

function values(overrides: Partial<InitValues> = {}): InitValues {
	return {
		name: "my-lib",
		packageVersion: "1.0.0",
		description: "",
		author: "",
		license: "MIT",
		sections: SECTIONS,
		bundleName: "mylib",
		platform: "browser",
		...overrides
	};
}

function fieldAt(plan: InitPlan, path: string): FieldChange {
	return plan.fields.find((change) => change.path.join(".") === path);
}

describe("InitPlan", () => {

	test("in an empty directory, every field and file is added", () => {
		const plan: InitPlan = createPlan(values(), null, {}, "1.2.3", 2026);

		expect(plan.fields.every((change) => change.status === "add")).toBe(true);
		expect(plan.files.map((change) => change.path)).toEqual([
			"tsconfig.json",
			"src/index.ts",
			"test/index.spec.ts",
			"README.md",
			".gitignore",
			"LICENSE",
			"conf/source-file-header.txt",
			"conf/banner.txt"
		]);
		expect(plan.files.every((change) => change.status === "add")).toBe(true);
	});

	test("pins the running version of the tool", () => {
		const packageJson: any = applyFields(null, createPlan(values(), null, {}, "1.2.3", 2026).fields, () => false);

		expect(packageJson.devDependencies).toEqual({ "@cydran/build": "1.2.3" });
	});

	test("adds the seven scripts", () => {
		const packageJson: any = applyFields(null, createPlan(values(), null, {}, "1.2.3", 2026).fields, () => false);

		expect(packageJson.scripts).toEqual({
			validate: "npx @cydran/build validate",
			fix: "npx @cydran/build fix",
			format: "npx @cydran/build format",
			build: "npx @cydran/build build",
			clean: "npx @cydran/build clean",
			test: "npx @cydran/build test",
			docs: "npx @cydran/build docs"
		});
	});

	test("writes only the configuration that differs from the defaults", () => {
		const plan: InitPlan = createPlan(values({ sections: ["format", "build"] }), null, {}, "1.2.3", 2026);
		const packageJson: any = applyFields(null, plan.fields, () => false);

		expect(packageJson["cydran-build"]).toEqual({ format: { active: true }, build: { active: true, name: "mylib" } });
	});

	test("sets the platform only when it is node, and the banner source when banner is picked", () => {
		const plan: InitPlan = createPlan(values({ platform: "node" }), null, {}, "1.2.3", 2026);
		const packageJson: any = applyFields(null, plan.fields, () => false);

		expect(packageJson["cydran-build"].build).toEqual({ active: true, name: "mylib", platform: "node" });
		expect(packageJson["cydran-build"].banner).toEqual({ active: true, source: "conf/banner.txt" });
	});

	test("points the package at the build output", () => {
		const packageJson: any = applyFields(null, createPlan(values(), null, {}, "1.2.3", 2026).fields, () => false);

		expect(packageJson.main).toBe("dist/mylib.js");
		expect(packageJson.module).toBe("./dist/mylib.mjs");
		expect(packageJson.typings).toBe("dist/mylib.d.ts");
		expect(packageJson.exports["."]).toEqual({
			types: "./dist/mylib.d.ts",
			import: "./dist/mylib.mjs",
			require: "./dist/mylib.js",
			default: "./dist/mylib.js"
		});
		expect(packageJson.files).toEqual(["dist/"]);
	});

	test("without sections, no configuration, build fields, header or banner", () => {
		const plan: InitPlan = createPlan(values({ sections: [], bundleName: null }), null, {}, "1.2.3", 2026);
		const packageJson: any = applyFields(null, plan.fields, () => false);

		expect(packageJson["cydran-build"]).toBeUndefined();
		expect(packageJson.main).toBeUndefined();
		expect(plan.files.map((change) => change.path)).toEqual(["tsconfig.json", "src/index.ts", "test/index.spec.ts", "README.md", ".gitignore", "LICENSE"]);
		expect(plan.stubs.map((stub) => stub.path)).toEqual(["LICENSE"]);
	});

	test("names the stubs to fill in", () => {
		const plan: InitPlan = createPlan(values(), null, {}, "1.2.3", 2026);

		expect(plan.stubs.map((stub) => stub.path)).toEqual(["LICENSE", "conf/source-file-header.txt", "conf/banner.txt"]);
	});

	test("starts src/index.ts and its test with the header for the current year", () => {
		const plan: InitPlan = createPlan(values(), null, {}, "1.2.3", 2026);
		const header: string = plan.files.find((change) => change.path === "conf/source-file-header.txt").content;
		const index: string = plan.files.find((change) => change.path === "src/index.ts").content;

		const spec: string = plan.files.find((change) => change.path === "test/index.spec.ts").content;

		expect(index.startsWith(header.replace("${year}", "2026"))).toBe(true);
		expect(spec.startsWith(header.replace("${year}", "2026"))).toBe(true);
	});

	test("in an existing package, keeps what is there unless a replacement is accepted", () => {
		const existing: any = { name: "old-lib", version: "2.0.0", scripts: { test: "jest", build: "npx @cydran/build build" } };
		const plan: InitPlan = createPlan(values(), existing, { "README.md": "# old-lib\n" }, "1.2.3", 2026);

		expect(fieldAt(plan, "name")).toBeUndefined();
		expect(fieldAt(plan, "scripts.test").status).toBe("replace");
		expect(fieldAt(plan, "scripts.test").existing).toBe("jest");
		expect(fieldAt(plan, "scripts.build").status).toBe("same");
		expect(plan.files.find((change) => change.path === "README.md").status).toBe("replace");

		const kept: any = applyFields(existing, plan.fields, () => false);
		const replaced: any = applyFields(existing, plan.fields, () => true);

		expect(kept.scripts.test).toBe("jest");
		expect(kept.version).toBe("2.0.0");
		expect(kept.scripts.validate).toBe("npx @cydran/build validate");
		expect(replaced.scripts.test).toBe("npx @cydran/build test");
		expect(existing.scripts.test).toBe("jest");
	});

});
