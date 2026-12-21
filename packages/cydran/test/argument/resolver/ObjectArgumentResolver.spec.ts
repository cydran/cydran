/*
 * Copyright (c) 2018-2026 The Cydran Team <https://cydran.io/>
 * SPDX-License-Identifier: MIT
 *
 * This file is part of Cydran and is licensed under the MIT License.
 * See the LICENSE file in the package root for details.
 */

import { beforeEach, beforeAll, describe, test, expect, afterEach, jest } from "@jest/globals";
import { Context } from "context/Context";
import ObjectArgumentResolver from "argument/resolver/ObjectArgumentResolver";
import GlobalContextImpl from "context/GlobalContextImpl";
import SimpleMap from "interface/SimpleMap";
import { PathError, ValidationError } from "error/Errors";

const idKey: string = "cydranProps";
let props: SimpleMap<unknown>;
let wkContext: Context;

const ABC_NAME_KEY = "cydran.test.abc";
const ABC_NAME_VAL = "ABC";
const XYZ_NAME_KEY = "cydran.test.xyz";
const XYZ_NAME_VAL = "XYZ";

function initProperties(): SimpleMap<string> {
	return {
		[ABC_NAME_KEY]: ABC_NAME_VAL,
		[XYZ_NAME_KEY]: XYZ_NAME_VAL
	};
}

let specimen: ObjectArgumentResolver;

describe("ObjectArgumentResolver", () => {
	beforeEach(() => {
		specimen = new ObjectArgumentResolver("whatever", []);
	});

	afterEach(() => {
		specimen = null;
	});

	beforeAll(() => {
		props = initProperties();
		wkContext = new GlobalContextImpl().createChild();
		wkContext.registerConstant(idKey, props);
		wkContext.getProperties().load(props);
	});

	test("specimen is whole", () => {
		expect(specimen).not.toBeNull();
	});

	test("resolve item", () => {
		specimen = new ObjectArgumentResolver(idKey, []);
		expect(specimen.resolve(wkContext)).toEqual(props);
	});

	test("resolve unknown item", () => {
		specimen = new ObjectArgumentResolver("bubba", []);
		expect(specimen.resolve(wkContext)).toBe(null);
	});

	describe("with an object path", () => {
		let root: Context;
		let admin: Context;
		let users: Context;

		beforeEach(() => {
			root = new GlobalContextImpl().createChild();
			admin = root.addChild("admin");
			users = admin.addChild("users");
			root.registerConstant("theme", "dark");
			admin.registerConstant("menu", "admin menu");
			users.registerConstant("repository", "users repository");
		});

		test("resolves a relative path into a child context", () => {
			specimen = new ObjectArgumentResolver("admin/users/repository", []);
			expect(specimen.resolve(root)).toBe("users repository");
		});

		test("resolves a path with a parent segment", () => {
			specimen = new ObjectArgumentResolver("../menu", []);
			expect(specimen.resolve(users)).toBe("admin menu");
		});

		test("resolves a path from the root context", () => {
			specimen = new ObjectArgumentResolver("/admin/users/repository", []);
			expect(specimen.resolve(admin)).toBe("users repository");
			specimen = new ObjectArgumentResolver("/theme", []);
			expect(specimen.resolve(users)).toBe("dark");
		});

		test("resolves an id from the context and its parents", () => {
			specimen = new ObjectArgumentResolver("menu", []);
			expect(specimen.resolve(users)).toBe("admin menu");
		});

		test("gives null for an unknown id at the end of a path", () => {
			specimen = new ObjectArgumentResolver("admin/nosuch", []);
			expect(specimen.resolve(root)).toBeNull();
		});

		test("throws a PathError for a path through a missing context", () => {
			specimen = new ObjectArgumentResolver("nosuch/x", []);
			expect(() => specimen.resolve(root)).toThrow(PathError);
			expect(() => specimen.resolve(root)).toThrow("Unknown path: nosuch/x");
		});

		test.each(["admin//x", "/", "admin/", "1admin/x"])("rejects the malformed value %s", (value: string) => {
			expect(() => new ObjectArgumentResolver(value, [])).toThrow(ValidationError);
		});
	});
});
