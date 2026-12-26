/*
 * Copyright (c) 2018-2026 The Cydran Team <https://cydran.io/>
 * SPDX-License-Identifier: MIT
 *
 * This file is part of Cydran and is licensed under the MIT License.
 * See the LICENSE file in the package root for details.
 */

import { test, expect, beforeAll, afterAll, beforeEach, afterEach, describe, jest } from "@jest/globals";
import Logger from "log/Logger";
import ScopeImpl from "scope/ScopeImpl";
import PROPS from "../log/loggerTestProps.json";
import PropertiesImpl from "properties/PropertiesImpl";
import { MutableProperties } from "properties/Property";
import ComparisonEvaluator from "eval/ComparisonEvaluator";
import getLogger from "log/getLogger";
import GlobalContextImpl from "context/GlobalContextImpl";
import { requireNotNull } from "util/Utils";

requireNotNull(GlobalContextImpl, "GlobalContextImpl");

interface Model {

	value: string;

}

let properties: MutableProperties = null;

const expression: string = "a + b + p(0) + s().scopeItem" as const;
let scope: ScopeImpl = null;

describe("ComparisonEvaluator", () => {
	beforeAll(() => {
		properties = new PropertiesImpl();
		properties.load(PROPS);
		scope = new ScopeImpl();
		scope.add("scopeItem", 8);
	});

	afterAll(() => {
		properties = null;
	});

	let specimen: ComparisonEvaluator = null;

	beforeEach(() => {
		specimen = new ComparisonEvaluator(expression, scope, getLogger("getter", `Getter: ${expression}`));
	});

	afterEach(() => {
		specimen = null;
	});

	test("new ComparisonEvaluator", () => {
		expect(specimen).not.toBeNull();
	});

	test("test", () => {
		expect(specimen.compare(1, 2, [() => 4])).toEqual(15);
	});
});

describe("ComparisonEvaluator compilation", () => {
	function createLogger(): Logger & { ifError: jest.Mock } {
		return { ifError: jest.fn() } as unknown as Logger & { ifError: jest.Mock };
	}

	test("the expression is compiled once across calls", () => {
		const compile = jest.spyOn(globalThis, "Function");
		const specimen: ComparisonEvaluator = new ComparisonEvaluator("(a - b) * p(0)", new ScopeImpl(), createLogger());
		const sorted: number[] = [3, 1, 2].sort((a: number, b: number) => specimen.compare(a, b, [() => -1]));
		const calls: number = compile.mock.calls.length;
		compile.mockRestore();

		expect(sorted).toEqual([3, 2, 1]);
		expect(calls).toBe(1);
	});

	test("a syntax error is logged on each call and not thrown", () => {
		const logger = createLogger();
		const specimen: ComparisonEvaluator = new ComparisonEvaluator("a -", new ScopeImpl(), logger);

		expect(specimen.compare(1, 2, [])).toEqual(0);
		expect(specimen.compare(2, 1, [])).toEqual(0);
		expect(logger.ifError).toHaveBeenCalledTimes(2);
	});
});
