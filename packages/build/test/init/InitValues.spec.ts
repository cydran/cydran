import {
	checkBundleName,
	checkName,
	checkPackageVersion,
	checkPlatform,
	checkSections,
	defaultBundleName,
	defaultName,
	parseSections
} from "../../src/init/InitValues.js";

describe("InitValues", () => {

	test("accepts npm package names and rejects others", () => {
		expect(checkName("my-lib")).toBeNull();
		expect(checkName("@scope/my.lib")).toBeNull();
		expect(checkName("My-Lib")).toMatch(/not a valid npm package name/);
		expect(checkName("not a name")).toMatch(/not a valid npm package name/);
		expect(checkName("_lib")).toMatch(/not a valid npm package name/);
		expect(checkName("a".repeat(215))).toMatch(/not a valid npm package name/);
	});

	test("defaults the name to the directory name only when npm accepts it", () => {
		expect(defaultName("demo-lib")).toBe("demo-lib");
		expect(defaultName("Not A Name")).toBeNull();
	});

	test("derives the bundle name from the package name", () => {
		expect(defaultBundleName("@scope/my-lib")).toBe("mylib");
		expect(defaultBundleName("demo.lib")).toBe("demolib");
		expect(defaultBundleName("123")).toBeNull();
		expect(defaultBundleName(null)).toBeNull();
	});

	test("checks bundle names, platforms and versions", () => {
		expect(checkBundleName("mylib")).toBeNull();
		expect(checkBundleName("my-lib")).toMatch(/not a valid bundle name/);
		expect(checkPlatform("node")).toBeNull();
		expect(checkPlatform("deno")).toMatch(/not a platform/);
		expect(checkPackageVersion("1.0.0")).toBeNull();
		expect(checkPackageVersion("0.7.0-snapshot")).toBeNull();
		expect(checkPackageVersion("1.0")).toMatch(/not a version/);
	});

	test("parses and checks sections", () => {
		expect(parseSections(" build, format ,,")).toEqual(["build", "format"]);
		expect(parseSections("")).toEqual([]);
		expect(checkSections(["build", "banner"])).toBeNull();
		expect(checkSections(["build", "lint"])).toBe("unknown section lint (sections: build, format, source-headers, unit-tests, banner)");
	});

});
