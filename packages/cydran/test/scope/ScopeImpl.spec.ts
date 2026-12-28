/*
 * Copyright (c) 2018-2026 The Cydran Team <https://cydran.io/>
 * SPDX-License-Identifier: MIT
 *
 * This file is part of Cydran and is licensed under the MIT License.
 * See the LICENSE file in the package root for details.
 */

import gc from "expose-gc/function";
import ScopeImpl from "scope/ScopeImpl";
import { describe, test, expect, jest } from "@jest/globals";

function initItems(instance: ScopeImpl): void {
	instance.add("add", (value: number) => value + 1);
	instance.add("sub", (value: number) => value - 1);
}

describe("ScopeImpl", () => {
	test("items registered", () => {
		const instance: ScopeImpl = new ScopeImpl();
		initItems(instance);
		expect((instance.getItems()["add"] as Function)(42)).toEqual(43);
		expect((instance.getItems()["sub"] as Function)(31337)).toEqual(31336);
	});

	test("items from parent", () => {
		const parent: ScopeImpl = new ScopeImpl();
		const instance: ScopeImpl = new ScopeImpl();
		instance.setParent(parent);
		initItems(instance);
		parent.add("mul", (value: number) => value * 2);
		parent.add("div", (value: number) => value / 2);
		parent.add("mod", (value: number) => value % 2);
		expect((instance.getItems()["add"] as Function)(42)).toEqual(43);
		expect((instance.getItems()["sub"] as Function)(31337)).toEqual(31336);
		expect((instance.getItems()["mul"] as Function)(4)).toEqual(8);
		expect((instance.getItems()["div"] as Function)(4)).toEqual(2);
		expect((instance.getItems()["mod"] as Function)(3)).toEqual(1);
	});

	test("items from parent with overrides", () => {
		const parent: ScopeImpl = new ScopeImpl();
		const instance: ScopeImpl = new ScopeImpl();
		instance.setParent(parent);
		initItems(instance);
		parent.add("mul", (value: number) => value * 2);
		parent.add("div", (value: number) => value / 2);
		parent.add("mod", (value: number) => value % 2);
		instance.add("mul", (value: number) => value * 4);
		expect((instance.getItems()["add"] as Function)(42)).toEqual(43);
		expect((instance.getItems()["sub"] as Function)(31337)).toEqual(31336);
		expect((instance.getItems()["mul"] as Function)(4)).toEqual(16);
		expect((instance.getItems()["div"] as Function)(4)).toEqual(2);
		expect((instance.getItems()["mod"] as Function)(3)).toEqual(1);
	});

	test("items from parents with overrides", () => {
		const parent0: ScopeImpl = new ScopeImpl();
		const parent1: ScopeImpl = new ScopeImpl();
		const instance: ScopeImpl = new ScopeImpl();
		instance.setParent(parent0);

		instance.add("alpha", "One");
		instance.add("beta", "Two");
		instance.add("gamma", "Three");
		instance.add("delta", "Four");

		expect(instance.getItems()["alpha"]).toEqual("One");
		expect(instance.getItems()["beta"]).toEqual("Two");
		expect(instance.getItems()["gamma"]).toEqual("Three");
		expect(instance.getItems()["delta"]).toEqual("Four");

		parent0.add("epsilon", "five");
		parent0.add("zeta", "six");
		parent1.add("alpha", "ONE");
		parent1.add("epsilon", "FIVE");
		parent1.add("zeta", "SIX");

		expect(instance.getItems()["alpha"]).toEqual("One");
		expect(instance.getItems()["beta"]).toEqual("Two");
		expect(instance.getItems()["gamma"]).toEqual("Three");
		expect(instance.getItems()["delta"]).toEqual("Four");
		expect(instance.getItems()["epsilon"]).toEqual("five");
		expect(instance.getItems()["zeta"]).toEqual("six");

		instance.setParent(parent1);

		expect(instance.getItems()["alpha"]).toEqual("One");
		expect(instance.getItems()["beta"]).toEqual("Two");
		expect(instance.getItems()["gamma"]).toEqual("Three");
		expect(instance.getItems()["delta"]).toEqual("Four");
		expect(instance.getItems()["epsilon"]).toEqual("FIVE");
		expect(instance.getItems()["zeta"]).toEqual("SIX");

		instance.remove("alpha");

		expect(instance.getItems()["alpha"]).toEqual("ONE");
		expect(instance.getItems()["beta"]).toEqual("Two");
		expect(instance.getItems()["gamma"]).toEqual("Three");
		expect(instance.getItems()["delta"]).toEqual("Four");
		expect(instance.getItems()["epsilon"]).toEqual("FIVE");
		expect(instance.getItems()["zeta"]).toEqual("SIX");
	});

	test("items from parents with overrides", () => {
		const parent0: ScopeImpl = new ScopeImpl();
		const parent1: ScopeImpl = new ScopeImpl();
		const instance: ScopeImpl = new ScopeImpl();
		instance.setParent(parent0);

		instance.add("alpha", "One");
		instance.add("beta", "Two");
		instance.add("gamma", "Three");
		instance.add("delta", "Four");

		expect(instance.getItems()["alpha"]).toEqual("One");
		expect(instance.getItems()["beta"]).toEqual("Two");
		expect(instance.getItems()["gamma"]).toEqual("Three");
		expect(instance.getItems()["delta"]).toEqual("Four");

		parent0.add("epsilon", "five");
		parent0.add("zeta", "six");
		parent1.add("alpha", "ONE");
		parent1.add("epsilon", "FIVE");
		parent1.add("zeta", "SIX");

		expect(instance.getItems()["alpha"]).toEqual("One");
		expect(instance.getItems()["beta"]).toEqual("Two");
		expect(instance.getItems()["gamma"]).toEqual("Three");
		expect(instance.getItems()["delta"]).toEqual("Four");
		expect(instance.getItems()["epsilon"]).toEqual("five");
		expect(instance.getItems()["zeta"]).toEqual("six");

		instance.setParent(parent1);

		expect(instance.getItems()["alpha"]).toEqual("One");
		expect(instance.getItems()["beta"]).toEqual("Two");
		expect(instance.getItems()["gamma"]).toEqual("Three");
		expect(instance.getItems()["delta"]).toEqual("Four");
		expect(instance.getItems()["epsilon"]).toEqual("FIVE");
		expect(instance.getItems()["zeta"]).toEqual("SIX");

		instance.remove("alpha");

		expect(instance.getItems()["alpha"]).toEqual("ONE");
		expect(instance.getItems()["beta"]).toEqual("Two");
		expect(instance.getItems()["gamma"]).toEqual("Three");
		expect(instance.getItems()["delta"]).toEqual("Four");
		expect(instance.getItems()["epsilon"]).toEqual("FIVE");
		expect(instance.getItems()["zeta"]).toEqual("SIX");
	});

	test("Add valid item", () => {
		const instance: ScopeImpl = new ScopeImpl();

		instance.add("alpha", "One");

		expect(instance.getItems()["alpha"]).toEqual("One");
	});

	test("Add invalid item", () => {
		const instance: ScopeImpl = new ScopeImpl();
		let thrown = null as unknown as Error;

		try {
			instance.add("invalid name", "One");
		} catch (e) {
			thrown = e;
		}

		expect(thrown).not.toBeNull();
		expect(thrown.name).toEqual("ValidationError");
		expect(thrown.message).toEqual("name must be valid");
	});

	test("Add null item", () => {
		const instance: ScopeImpl = new ScopeImpl();
		let thrown = null as unknown as Error;

		try {
			instance.add(null, "One");
		} catch (e) {
			thrown = e;
		}

		expect(thrown).not.toBeNull();
		expect(thrown.name).toEqual("NullValueError");
		expect(thrown.message).toEqual("name shall not be null");
	});

	test("Remove invalid item", () => {
		const instance: ScopeImpl = new ScopeImpl();
		let thrown = null as unknown as Error;

		try {
			instance.remove("invalid name");
		} catch (e) {
			thrown = e;
		}

		expect(thrown).not.toBeNull();
		expect(thrown.name).toEqual("ValidationError");
		expect(thrown.message).toEqual("name must be valid");
	});

	test("Remove null item", () => {
		const instance: ScopeImpl = new ScopeImpl();
		let thrown = null as unknown as Error;

		try {
			instance.remove(null);
		} catch (e) {
			thrown = e;
		}

		expect(thrown).not.toBeNull();
		expect(thrown.name).toEqual("NullValueError");
		expect(thrown.message).toEqual("name shall not be null");
	});
});

describe("ScopeImpl children", () => {
	// A WeakRef read in the current job keeps its target alive until the job ends, so yield before each collection
	async function collect(): Promise<void> {
		for (let i = 0; i < 3; i++) {
			await new Promise((resolve) => setTimeout(resolve, 0));
			gc();
		}
	}

	function childCount(scope: ScopeImpl): number {
		return (scope as unknown as { children: unknown[] }).children.length;
	}

	function addDroppedChild(parent: ScopeImpl): void {
		const child: ScopeImpl = new ScopeImpl();
		child.setParent(parent);
	}

	test("a child that nothing refers to is dropped", async () => {
		const parent: ScopeImpl = new ScopeImpl();
		addDroppedChild(parent);
		expect(childCount(parent)).toEqual(1);

		await collect();
		parent.add("alpha", "One");

		expect(childCount(parent)).toEqual(0);
	});

	test("a child that is kept still gets the parent's items", async () => {
		const parent: ScopeImpl = new ScopeImpl();
		const kept: ScopeImpl = new ScopeImpl();
		kept.setParent(parent);

		for (let i = 0; i < 10; i++) {
			addDroppedChild(parent);
		}

		await collect();
		parent.add("alpha", "One");

		expect(childCount(parent)).toEqual(1);
		expect(kept.getItems()["alpha"]).toEqual("One");
	});

	test("children that are dropped are pruned as new ones are added", async () => {
		const parent: ScopeImpl = new ScopeImpl();

		for (let i = 0; i < 100; i++) {
			addDroppedChild(parent);
		}

		await collect();

		for (let i = 0; i < 100; i++) {
			addDroppedChild(parent);
		}

		expect(childCount(parent)).toBeLessThanOrEqual(100);
	});

	test("a child that moves to another parent stops getting the old parent's items", () => {
		const parent0: ScopeImpl = new ScopeImpl();
		const parent1: ScopeImpl = new ScopeImpl();
		const child: ScopeImpl = new ScopeImpl();
		child.setParent(parent0);
		child.setParent(parent1);

		parent0.add("alpha", "One");

		expect(childCount(parent0)).toEqual(0);
		expect(childCount(parent1)).toEqual(1);
		expect(child.getItems()["alpha"]).toBeUndefined();
	});
});

describe("ScopeImpl descendants", () => {
	function chain(length: number): ScopeImpl[] {
		const scopes: ScopeImpl[] = [new ScopeImpl()];

		for (let i = 1; i < length; i++) {
			scopes.push(scopes[i - 1].extend() as ScopeImpl);
		}

		return scopes;
	}

	test("an item added at the top reaches every scope below", () => {
		const scopes: ScopeImpl[] = chain(4);

		scopes[0].add("alpha", "One");

		for (const scope of scopes) {
			expect(scope.getItems()["alpha"]).toEqual("One");
		}
	});

	test("an item removed at the top leaves every scope below", () => {
		const scopes: ScopeImpl[] = chain(4);
		scopes[0].add("alpha", "One");

		scopes[0].remove("alpha");

		for (const scope of scopes) {
			expect(scope.getItems()["alpha"]).toBeUndefined();
		}
	});

	test("an item of a scope below wins over one added at the top", () => {
		const scopes: ScopeImpl[] = chain(3);
		scopes[1].add("alpha", "Middle");

		scopes[0].add("alpha", "Top");

		expect(scopes[1].getItems()["alpha"]).toEqual("Middle");
		expect(scopes[2].getItems()["alpha"]).toEqual("Middle");
	});

	test("the children of a scope that gets a new parent take the new parent's items", () => {
		const parent: ScopeImpl = new ScopeImpl();
		parent.add("alpha", "One");
		const scope: ScopeImpl = new ScopeImpl();
		const child: ScopeImpl = scope.extend() as ScopeImpl;

		scope.setParent(parent);

		expect(child.getItems()["alpha"]).toEqual("One");
	});
});
