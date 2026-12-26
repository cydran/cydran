/*
 * Copyright (c) 2018-2026 The Cydran Team <https://cydran.io/>
 * SPDX-License-Identifier: MIT
 *
 * This file is part of Cydran and is licensed under the MIT License.
 * See the LICENSE file in the package root for details.
 */

import { describe, expect, test } from "@jest/globals";
import PropertyFallbackAccessArgumentResolver from "argument/resolver/PropertyFallbackAccessArgumentResolver";
import { Context } from "context/Context";
import GlobalContextImpl from "context/GlobalContextImpl";
import PropertyFallbackAccess from "properties/PropertyFallbackAccess";

class Observer {

	public calls: string[] = [];

	public onChange(key: string, value: string): void {
		this.calls.push(key + "=" + value);
	}

}

function createContext(): Context {
	const context: Context = new GlobalContextImpl().createChild();
	context.getProperties().load({ "cydran.test.level": "general", "cydran.test.alpha.level": "specific" });

	return context;
}

describe("PropertyFallbackAccessArgumentResolver", () => {
	test("get reads the preferred key of the resolving context", () => {
		const specimen: PropertyFallbackAccess = new PropertyFallbackAccessArgumentResolver().resolve(createContext());

		expect(specimen.get("cydran.test.alpha.level", "cydran.test")).toEqual("specific");
	});

	test("get falls back to the more general key", () => {
		const specimen: PropertyFallbackAccess = new PropertyFallbackAccessArgumentResolver().resolve(createContext());

		expect(specimen.get("cydran.test.beta.level", "cydran.test")).toEqual("general");
	});

	test("subscribe registers the named method for changes of the effective value", () => {
		const context: Context = createContext();
		const observer: Observer = new Observer();
		const specimen: PropertyFallbackAccess = new PropertyFallbackAccessArgumentResolver().resolve(context);

		specimen.subscribe(observer, "onChange", "cydran.test.beta.level", "cydran.test");
		context.getProperties().set("cydran.test.level", "changed");

		expect(observer.calls).toEqual(["cydran.test.level=changed"]);
	});

	test("acts on the properties of the context it was resolved in", () => {
		const first: Context = createContext();
		const second: Context = createContext();
		second.getProperties().set("cydran.test.alpha.level", "other");

		expect(new PropertyFallbackAccessArgumentResolver().resolve(first).get("cydran.test.alpha.level")).toEqual("specific");
		expect(new PropertyFallbackAccessArgumentResolver().resolve(second).get("cydran.test.alpha.level")).toEqual("other");
	});
});
