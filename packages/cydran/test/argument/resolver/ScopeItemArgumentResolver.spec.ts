/*
 * Copyright (c) 2018-2026 The Cydran Team <https://cydran.io/>
 * SPDX-License-Identifier: MIT
 *
 * This file is part of Cydran and is licensed under the MIT License.
 * See the LICENSE file in the package root for details.
 */

import ScopeItemArgumentResolver from "argument/resolver/ScopeItemArgumentResolver";
import { Context } from "context/Context";
import GlobalContextImpl from "context/GlobalContextImpl";
import { describe, beforeEach, afterEach, beforeAll, test, expect } from "@jest/globals";

const specimenName: string = "XYZ";

let wkContext: Context;
let specimen: ScopeItemArgumentResolver;

describe("ScopeItemArgumentResolver", () => {
	beforeEach(() => {
		specimen = new ScopeItemArgumentResolver("name");
	});

	afterEach(() => {
		specimen = null;
	});

	beforeAll(() => {
		wkContext = new GlobalContextImpl().createChild();
		wkContext.getScope().add("name", specimenName);
	});

	test(`specimen is whole`, () => {
		expect(specimen).not.toBeNull();
	});

	test(`resolve item`, () => {
		expect(specimen.resolve(wkContext)).toEqual(specimenName);
	});

	test(`resolve unknown item`, () => {
		specimen = new ScopeItemArgumentResolver("bubba");
		expect(specimen.resolve(wkContext)).toBe(null);
	});
});

describe("ScopeItemArgumentResolver in a child context", () => {
	test("resolve an item of a parent context", () => {
		const parent: Context = new GlobalContextImpl().createChild();
		parent.getScope().add("inherited", specimenName);
		const child: Context = parent.addChild("child");

		expect(new ScopeItemArgumentResolver("inherited").resolve(child)).toEqual(specimenName);
	});

	test("resolve the child context's own item over the parent's", () => {
		const parent: Context = new GlobalContextImpl().createChild();
		parent.getScope().add("shared", "parent");
		const child: Context = parent.addChild("child");
		child.getScope().add("shared", "child");

		expect(new ScopeItemArgumentResolver("shared").resolve(child)).toEqual("child");
	});
});
