/*
 * Copyright (c) 2018-2026 The Cydran Team <https://cydran.io/>
 * SPDX-License-Identifier: MIT
 *
 * This file is part of Cydran and is licensed under the MIT License.
 * See the LICENSE file in the package root for details.
 */

import { describe, expect, test } from "@jest/globals";
import { Context } from "context/Context";
import GlobalContextImpl from "context/GlobalContextImpl";
import GlobalContextHolder from "context/GlobalContextHolder";
import ContextLoggerImpl from "log/ContextLoggerImpl";
import { NullValueError } from "error/Errors";

function createRoot(properties: Record<string, unknown>): Context {
	const context: Context = new GlobalContextImpl().createChild();
	context.getProperties().load(properties);

	return context;
}

describe("ContextLoggerImpl", () => {
	test("answers key and label without resolving a logger", () => {
		let calls: number = 0;
		const specimen: ContextLoggerImpl = new ContextLoggerImpl(
			() => {
				calls++;
				return null;
			},
			"component-0-0-1",
			"Component[x] 0-0-1"
		);

		expect(specimen.getKey()).toEqual("component-0-0-1");
		expect(specimen.getLabel()).toEqual("Component[x] 0-0-1");
		expect(calls).toEqual(0);
	});

	test("uses the key as label when none is given", () => {
		expect(new ContextLoggerImpl(() => null, "stage").getLabel()).toEqual("stage");
	});

	test("reads the properties of the context the function returns", () => {
		const context: Context = createRoot({ "cydran.logging.level": "error", "cydran.logging.component-0-0-1.level": "trace" });
		const specimen: ContextLoggerImpl = new ContextLoggerImpl(() => context, "component-0-0-1");

		expect(specimen.getLevel()).toEqual("TRACE");
		expect(specimen.isTrace()).toBe(true);
	});

	test("gets the context segments of a child context", () => {
		const root: Context = createRoot({
			"cydran.logging.level": "error",
			"cydran.logging.admin.users.component-0-0-1.level": "info"
		});
		const users: Context = root.addChild("admin").addChild("users");
		const specimen: ContextLoggerImpl = new ContextLoggerImpl(() => users, "component-0-0-1");

		expect(specimen.getLevel()).toEqual("INFO");
	});

	test("follows a change of context on the next call", () => {
		const first: Context = createRoot({ "cydran.logging.level": "error" });
		const second: Context = createRoot({ "cydran.logging.level": "warn" });
		let current: Context = first;
		const specimen: ContextLoggerImpl = new ContextLoggerImpl(() => current, "component-0-0-1");

		expect(specimen.getLevel()).toEqual("ERROR");
		current = second;
		expect(specimen.getLevel()).toEqual("WARN");
	});

	test("follows a property change in its context", () => {
		const context: Context = createRoot({ "cydran.logging.level": "error" });
		const specimen: ContextLoggerImpl = new ContextLoggerImpl(() => context, "component-0-0-1");

		expect(specimen.getLevel()).toEqual("ERROR");
		context.getProperties().set("cydran.logging.component-0-0-1.level", "debug");
		expect(specimen.getLevel()).toEqual("DEBUG");
	});

	test("uses the global context while the function returns no context", () => {
		const specimen: ContextLoggerImpl = new ContextLoggerImpl(() => undefined, "component-0-0-1");
		const expected: string = (
			GlobalContextHolder.getContext().getObject("logger", "component-0-0-1") as unknown as { getLevel(): string }
		).getLevel();

		expect(specimen.getLevel()).toEqual(expected);
	});

	test("requires a context function and a key", () => {
		expect(() => new ContextLoggerImpl(null, "key")).toThrow(NullValueError);
		expect(() => new ContextLoggerImpl(() => null, null)).toThrow(NullValueError);
	});
});
