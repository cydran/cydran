/*
 * Copyright (c) 2018-2026 The Cydran Team <https://cydran.io/>
 * SPDX-License-Identifier: MIT
 *
 * This file is part of Cydran and is licensed under the MIT License.
 * See the LICENSE file in the package root for details.
 */

import { argumentsBuilder, Component, Context } from "@cydran/cydran";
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

class Service {

	public readonly dependency: unknown;

	constructor(dependency: unknown) {
		this.dependency = dependency;
	}

}

class ProvidedService {

	public readonly provider: () => unknown;

	constructor(provider: () => unknown) {
		this.provider = provider;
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

	describe("argumentsBuilder()", () => {
		let billing: Context = null;

		beforeEach(() => {
			billing = root.addChild("billing");
			users.registerConstant("repository", "users repository");
			billing.registerConstant("invoices", "billing invoices");
		});

		test("with() resolves a relative path into a child context", () => {
			root.registerSingleton("svc", Service, argumentsBuilder().with("admin/users/repository").build());

			expect(root.getObject<Service>("svc").dependency).toBe("users repository");
		});

		test("with() resolves a path with a parent segment from the context it is registered in", () => {
			users.registerSingleton("svc", Service, argumentsBuilder().with("../repository").build());

			expect(users.getObject<Service>("svc").dependency).toBe("admin repository");
		});

		test("with() resolves a path from the root context", () => {
			users.registerSingleton("svc", Service, argumentsBuilder().with("/billing/invoices").build());

			expect(users.getObject<Service>("svc").dependency).toBe("billing invoices");
		});

		test("with() still resolves an id", () => {
			users.registerSingleton("svc", Service, argumentsBuilder().with("repository").build());

			expect(users.getObject<Service>("svc").dependency).toBe("users repository");
		});

		test("withProvider() gives a function that looks a path up", () => {
			root.registerSingleton("svc", ProvidedService, argumentsBuilder().withProvider("admin/users/repository").build());

			expect(root.getObject<ProvidedService>("svc").provider()).toBe("users repository");
		});

		test("a relative path resolves from the calling context with local resolution", () => {
			root.registerPrototype("origin", Service, argumentsBuilder().with("./repository").build());
			root.registerPrototype("local", Service, argumentsBuilder().with("./repository").build(), true);

			expect(users.getObject<Service>("origin").dependency).toBeNull();
			expect(users.getObject<Service>("local").dependency).toBe("users repository");
		});

		test("throws a PathError when the object is requested and the path leads through a missing context", () => {
			root.registerSingleton("svc", Service, argumentsBuilder().with("nosuch/x").build());

			const error: Error = thrownBy(() => root.getObject("svc"));

			expect(error).not.toBeNull();
			expect(error.name).toBe("PathError");
			expect(error.message).toBe("Unknown path: nosuch/x");
		});

		test("rejects a malformed path at once", () => {
			const error: Error = thrownBy(() => argumentsBuilder().with("admin//x"));

			expect(error).not.toBeNull();
			expect(error.name).toBe("ValidationError");
		});
	});
});
