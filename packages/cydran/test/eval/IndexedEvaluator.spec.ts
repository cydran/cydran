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
import IndexedEvaluator from "eval/IndexedEvaluator";
import { asString } from "util/AsFunctions";
import getLogger from "log/getLogger";
import GlobalContextImpl from "context/GlobalContextImpl";
import { requireNotNull } from "util/Utils";

interface Model {

	value: string;

}

let wkProps: MutableProperties = null;

const expression: string = "v().value + $index + p(0) + s().scopeValue()" as const;
let scope: ScopeImpl = null;
let modelInstance: Model = null as unknown as Model;
let valueInstance: any = null as unknown as any;

requireNotNull(GlobalContextImpl, "GlobalContextImpl");

describe("IndexedEvaluator", () => {
	beforeAll(() => {
		wkProps = new PropertiesImpl();
		wkProps.load(PROPS);
		scope = new ScopeImpl();
		scope.setMFn(() => modelInstance);
		scope.setVFn(() => valueInstance);
		scope.add("scopeValue", () => "Gamma");
	});

	afterAll(() => {
		wkProps = null;
	});

	let specimen: IndexedEvaluator<Object> = null;

	beforeEach(() => {
		modelInstance = {
			value: "foo"
		};

		valueInstance = {};

		specimen = new IndexedEvaluator(expression, scope, asString, getLogger("test-logger", `Getter: ${expression}`));
	});

	afterEach(() => {
		modelInstance = null as unknown as Model;
		valueInstance = null;
		specimen = null;
	});

	test("new IndexedEvaluator", () => {
		expect(specimen).not.toBeNull();
	});

	test("test", () => {
		expect(specimen.test(modelInstance, 0, [() => "Alpha"])).toEqual("foo0AlphaGamma");
		modelInstance.value = "bar";
		expect(specimen.test(modelInstance, 1, [() => "Beta"])).toEqual("bar1BetaGamma");
	});
});

describe("IndexedEvaluator compilation", () => {
	function createLogger(): Logger & { ifError: jest.Mock } {
		return { ifError: jest.fn() } as unknown as Logger & { ifError: jest.Mock };
	}

	test("the expression is compiled once across calls", () => {
		const compile = jest.spyOn(globalThis, "Function");
		const specimen: IndexedEvaluator<unknown> = new IndexedEvaluator("v().n > p(0)", new ScopeImpl(), null, createLogger());
		const results: unknown[] = [1, 5, 9].map((n: number, index: number) => specimen.test({ n: n }, index, [() => 4]));
		const calls: number = compile.mock.calls.length;
		compile.mockRestore();

		expect(results).toEqual([false, true, true]);
		expect(calls).toBe(1);
	});

	test("a syntax error is logged on each call and not thrown", () => {
		const logger = createLogger();
		const specimen: IndexedEvaluator<string> = new IndexedEvaluator("v(", new ScopeImpl(), asString, logger);

		expect(specimen.test({}, 0, [])).toEqual(asString(null));
		expect(specimen.test({}, 1, [])).toEqual(asString(null));
		expect(logger.ifError).toHaveBeenCalledTimes(2);
	});
});
