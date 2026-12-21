/*
 * Copyright (c) 2018-2026 The Cydran Team <https://cydran.io/>
 * SPDX-License-Identifier: MIT
 *
 * This file is part of Cydran and is licensed under the MIT License.
 * See the LICENSE file in the package root for details.
 */

import { Component, Context } from "@cydran/cydran";
import { Harness } from "@cydran/testsupport";
import { beforeEach, describe, expect, test } from "@jest/globals";

class ParentComponent extends Component {

	constructor() {
		super(`<div><c-region name="slot"></c-region></div>`);
	}

}

class PathComponent extends Component {

	constructor(path: string) {
		super(`<div><c-region path="${path}"></c-region></div>`);
	}

}

class LeafComponent extends Component {

	constructor() {
		super(`<p>Leaf</p>`);
	}

}

function thrownBy(fn: () => void): Error {
	let error: Error = null;

	try {
		fn();
	} catch (e) {
		error = e as Error;
	}

	return error;
}

describe("Object paths", () => {
	let harness: Harness<ParentComponent> = null;
	let root: Context = null;
	let admin: Context = null;
	let users: Context = null;

	beforeEach(() => {
		harness = new Harness<ParentComponent>(() => new ParentComponent());
		harness.start();
		root = harness.getContext();
		admin = root.addChild("admin");
		users = admin.addChild("users");
		root.registerConstant("theme", "dark");
		admin.registerConstant("repository", "admin repository");
		admin.registerPrototype("widget", LeafComponent);
	});

	describe("getObject()", () => {
		test("resolves paths through existing contexts", () => {
			expect(root.getObject("admin/repository")).toBe("admin repository");
			expect(users.getObject("/admin/repository")).toBe("admin repository");
			expect(users.getObject("../repository")).toBe("admin repository");
			expect(users.getObject("/theme")).toBe("dark");
		});

		test("gives null for an unknown id at the end of a path", () => {
			expect(root.getObject("admin/nosuch")).toBeNull();
		});

		test.each([
			["a relative path", "nosuch/x"],
			["a path from the root", "/nosuch/x"],
			["a deeper relative path", "admin/nosuch/x"],
			["a deeper path from the root", "/admin/users/nosuch/x"]
		])("throws a PathError for %s through a missing context (%s)", (_label: string, path: string) => {
			const error: Error = thrownBy(() => users.getObject(path));

			expect(error).not.toBeNull();
			expect(error.name).toBe("PathError");
			expect(error.message).toBe(`Unknown path: ${path}`);
		});

		test("throws a PathError for a parent path to a missing context", () => {
			const error: Error = thrownBy(() => admin.getObject("../nosuch/x"));

			expect(error).not.toBeNull();
			expect(error.name).toBe("PathError");
			expect(error.message).toBe("Unknown path: ../nosuch/x");
		});
	});

	describe("a region's path", () => {
		test("places the object a path leads to", () => {
			harness.getComponent().$c().regions().set("slot", new PathComponent("admin/widget"));

			expect(harness.getDocument().body.innerHTML).toContain("<p>Leaf</p>");
		});

		test("throws a PathError when the path leads through a missing context", () => {
			const error: Error = thrownBy(() => harness.getComponent().$c().regions().set("slot", new PathComponent("nosuch/x")));

			expect(error).not.toBeNull();
			expect(error.name).toBe("PathError");
			expect(error.message).toBe("Unknown path: nosuch/x");
		});
	});
});
