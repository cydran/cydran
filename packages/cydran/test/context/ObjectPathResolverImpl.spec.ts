/*
 * Copyright (c) 2018-2026 The Cydran Team <https://cydran.io/>
 * SPDX-License-Identifier: MIT
 *
 * This file is part of Cydran and is licensed under the MIT License.
 * See the LICENSE file in the package root for details.
 */

import { describe, expect, test, beforeEach } from "@jest/globals";
import ObjectPathResolverImpl from "context/ObjectPathResolverImpl";
import { Context } from "context/Context";
import GlobalContextImpl from "context/GlobalContextImpl";

describe("ObjectPathResolverImpl", () => {
	let specimen: ObjectPathResolverImpl = null;
	let rootContext: Context = null;
	let childContext: Context = null;
	let grandChildContext: Context = null;

	beforeEach(() => {
		specimen = new ObjectPathResolverImpl();
		rootContext = new GlobalContextImpl().createChild();
		childContext = rootContext.addChild("foo");
		grandChildContext = childContext.addChild("bar");
		rootContext.registerConstant("rootValue", "in root");
		childContext.registerConstant("childValue", "in foo");
		grandChildContext.registerConstant("grandChildValue", "in bar");
	});

	describe("paths that resolve", () => {
		test.each([
			["an id", "rootValue", "in root"],
			["a relative path", "foo/childValue", "in foo"],
			["a two-level relative path", "foo/bar/grandChildValue", "in bar"],
			["a path from the root", "/foo/childValue", "in foo"],
			["an id in the root context", "/rootValue", "in root"],
			["a path with a dot segment", "./rootValue", "in root"],
			["a path back up", "foo/../rootValue", "in root"]
		])("%s (%s) from the root context", (_label: string, path: string, expected: string) => {
			expect(specimen.resolve(rootContext, path)).toBe(expected);
		});

		test("a parent path from a grandchild", () => {
			expect(specimen.resolve(grandChildContext, "../childValue")).toBe("in foo");
		});

		test("an id found in a parent of the context reached", () => {
			expect(specimen.resolve(grandChildContext, "../../foo/bar/rootValue")).toBe("in root");
		});
	});

	describe("an unknown id", () => {
		test.each(["nosuch", "foo/nosuch", "/foo/bar/nosuch"])("%s gives null", (path: string) => {
			expect(specimen.resolve(rootContext, path)).toBeNull();
		});
	});

	describe("a path through a missing context", () => {
		test.each(["nosuch/x", "/nosuch/x", "foo/nosuch/x", "/foo/nosuch/x", "foo/bar/nosuch/x", "nosuch/foo/x"])(
			"%s from the root context throws a PathError",
			(path: string) => {
				expect(() => specimen.resolve(rootContext, path)).toThrow(`Unknown path: ${path}`);
			}
		);

		test("../nosuch/x from a child throws a PathError", () => {
			expect(() => specimen.resolve(childContext, "../nosuch/x")).toThrow("Unknown path: ../nosuch/x");
		});

		test("the error is a PathError", () => {
			let error: Error = null;

			try {
				specimen.resolve(grandChildContext, "/nosuch/x");
			} catch (e) {
				error = e as Error;
			}

			expect(error).not.toBeNull();
			expect(error.name).toBe("PathError");
		});
	});

	describe("invalid paths", () => {
		test.each(["foo//x", "/", "foo/", "1foo/x"])("%s throws Invalid path", (path: string) => {
			expect(() => specimen.resolve(rootContext, path)).toThrow(`Invalid path: ${path}`);
		});
	});
});
