/*
 * Copyright (c) 2018-2026 The Cydran Team <https://cydran.io/>
 * SPDX-License-Identifier: MIT
 *
 * This file is part of Cydran and is licensed under the MIT License.
 * See the LICENSE file in the package root for details.
 */

import { describe, expect, test, beforeEach } from "@jest/globals";
import ContextPathResolverImpl from "context/ContextPathResolverImpl";
import { Context } from "context/Context";
import GlobalContextImpl from "context/GlobalContextImpl";

describe("ContextPathResolverImpl", () => {
	let specimen: ContextPathResolverImpl = null;
	let rootContext: Context = null;
	let childContext: Context = null;
	let grandChildContext: Context = null;

	beforeEach(() => {
		specimen = new ContextPathResolverImpl();
		rootContext = new GlobalContextImpl().createChild();
		childContext = rootContext.addChild("foo");
		grandChildContext = childContext.addChild("bar");
	});

	test("resolve - Local path from root", () => {
		const result: Context = specimen.resolve(rootContext, ".");
		expect(result).toBe(rootContext);
	});

	test("resolve - Local path from child", () => {
		const result: Context = specimen.resolve(childContext, ".");
		expect(result).toBe(childContext);
	});

	test("resolve - Local path from grandchild", () => {
		const result: Context = specimen.resolve(grandChildContext, ".");
		expect(result).toBe(grandChildContext);
	});

	test("resolve - parent path from child", () => {
		const result: Context = specimen.resolve(childContext, "..");
		expect(result).toBe(rootContext);
	});

	test("resolve - parent path from grandchild", () => {
		const result: Context = specimen.resolve(grandChildContext, "..");
		expect(result).toBe(childContext);
	});

	test("resolve - Child path from root", () => {
		const result: Context = specimen.resolve(rootContext, "foo");
		expect(result).toBe(childContext);
	});

	test("resolve - Child path from child", () => {
		const result: Context = specimen.resolve(childContext, "bar");
		expect(result).toBe(grandChildContext);
	});

	test("resolve - Child path from grandchild", () => {
		expect(() => specimen.resolve(grandChildContext, "baz")).toThrow();
	});

	test("resolve - Invalid path", () => {
		expect(() => specimen.resolve(rootContext, "baz")).toThrow();
	});

	test("resolve - Grandchild path from root", () => {
		const result: Context = specimen.resolve(rootContext, "foo/bar");
		expect(result).toBe(grandChildContext);
	});

	test("resolve - Child path from root with relative", () => {
		const result: Context = specimen.resolve(rootContext, "foo/bar/..");
		expect(result).toBe(childContext);
	});

	test("resolve - Child path from root with complex relative", () => {
		const result: Context = specimen.resolve(rootContext, "foo/bar/../bar/../bar/../..");
		expect(result).toBe(rootContext);
	});

	test("resolve - Child path from root with invalid trailing slash", () => {
		expect(() => specimen.resolve(rootContext, "foo/bar/../bar/../bar/../../")).toThrow();
	});
	describe("paths from the root context", () => {
		test.each([
			["/", "root"],
			["/foo", "child"],
			["/foo/bar", "grandchild"],
			["/foo/bar/baz", "great-grandchild"],
			["/.", "root"],
			["/..", "root"],
			["/foo/.", "child"],
			["/foo/bar/..", "child"]
		])("%s resolves to the %s context, from the great-grandchild context", (path: string, expected: string) => {
			const greatGrandChildContext: Context = grandChildContext.addChild("baz");
			const contexts: Record<string, Context> = {
				root: rootContext,
				child: childContext,
				grandchild: grandChildContext,
				"great-grandchild": greatGrandChildContext
			};
			const result: Context = specimen.resolve(greatGrandChildContext, path);
			expect(result).toBe(contexts[expected]);
		});

		test("a missing child of the root context is an unknown path", () => {
			expect(() => specimen.resolve(grandChildContext, "/nosuch")).toThrow("Unknown path: /nosuch");
		});

		test.each(["//", "/foo/", "/1foo", "/foo//bar"])("%s is an invalid path", (path: string) => {
			expect(() => specimen.resolve(grandChildContext, path)).toThrow("Invalid path: " + path);
		});
	});

	describe("a trailing dot", () => {
		test("a relative path ending in a dot resolves to the context reached", () => {
			const result: Context = specimen.resolve(rootContext, "foo/.");
			expect(result).toBe(childContext);
		});

		test("a longer relative path ending in a dot resolves to the context reached", () => {
			const result: Context = specimen.resolve(rootContext, "foo/bar/.");
			expect(result).toBe(grandChildContext);
		});
	});
});
