/*
 * Copyright (c) 2018-2026 The Cydran Team <https://cydran.io/>
 * SPDX-License-Identifier: MIT
 *
 * This file is part of Cydran and is licensed under the MIT License.
 * See the LICENSE file in the package root for details.
 */

import ProviderArgumentResolver from "argument/resolver/ProviderArgumentResolver";
import GlobalContextImpl from "context/GlobalContextImpl";
import { beforeEach, describe, expect, test } from "@jest/globals";
import { Context } from "context/Context";
import { PathError, ValidationError } from "error/Errors";
import { PropertyProvider } from "CydranTypes";

class Counter {

	private static count: number = 0;

	public readonly value: number;

	constructor() {
		Counter.count++;
		this.value = Counter.count;
	}

}

describe("ProviderArgumentResolver", () => {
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
		users.registerPrototype("counter", Counter);
	});

	test("provides an object by id", () => {
		const provider: PropertyProvider<unknown> = new ProviderArgumentResolver("menu").resolve(users);
		expect(provider()).toBe("admin menu");
	});

	test("provides an object by relative path", () => {
		const provider: PropertyProvider<unknown> = new ProviderArgumentResolver("admin/users/repository").resolve(root);
		expect(provider()).toBe("users repository");
	});

	test("provides an object by a path with a parent segment", () => {
		const provider: PropertyProvider<unknown> = new ProviderArgumentResolver("../menu").resolve(users);
		expect(provider()).toBe("admin menu");
	});

	test("provides an object by a path from the root context", () => {
		const provider: PropertyProvider<unknown> = new ProviderArgumentResolver("/theme").resolve(users);
		expect(provider()).toBe("dark");
	});

	test("looks the object up on each call", () => {
		const provider: PropertyProvider<unknown> = new ProviderArgumentResolver("admin/users/counter").resolve(root);
		const first: Counter = provider() as Counter;
		const second: Counter = provider() as Counter;
		expect(first).toBeInstanceOf(Counter);
		expect(second).toBeInstanceOf(Counter);
		expect(second).not.toBe(first);
	});

	test("gives null for an unknown id at the end of a path", () => {
		const provider: PropertyProvider<unknown> = new ProviderArgumentResolver("admin/nosuch").resolve(root);
		expect(provider()).toBeNull();
	});

	test("throws a PathError when called with a path through a missing context", () => {
		const provider: PropertyProvider<unknown> = new ProviderArgumentResolver("nosuch/x").resolve(root);
		expect(() => provider()).toThrow(PathError);
		expect(() => provider()).toThrow("Unknown path: nosuch/x");
	});

	test.each(["admin//x", "/", "admin/", "1admin/x"])("rejects the malformed value %s", (value: string) => {
		expect(() => new ProviderArgumentResolver(value)).toThrow(ValidationError);
	});
});
