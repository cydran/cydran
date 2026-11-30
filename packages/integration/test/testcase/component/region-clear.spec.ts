/*
 * Copyright (c) 2018-2026 The Cydran Team <https://cydran.io/>
 * SPDX-License-Identifier: MIT
 *
 * This file is part of Cydran and is licensed under the MIT License.
 * See the LICENSE file in the package root for details.
 */

import { Component, Stage, create } from "@cydran/cydran";
import { afterEach, beforeEach, describe, expect, test } from "@jest/globals";

class Parent extends Component {

	constructor() {
		super('<div><c-region name="slot"></c-region></div>');
	}

}

class Child extends Component {

	private unmounts: number;

	constructor() {
		super('<p data-testid="child">child</p>');
		this.unmounts = 0;
	}

	public onUnmount(): void {
		this.unmounts++;
	}

	public getUnmounts(): number {
		return this.unmounts;
	}

}

describe("Clearing a region with set(name, null)", () => {
	let stage: Stage;

	let parent: Parent;

	beforeEach(() => {
		document.body.innerHTML = "<div></div>";
		stage = create("body", { "cydran.logging.level": "WARN" });
		stage.start();
		parent = new Parent();
		stage.setComponent(parent);
	});

	afterEach(() => {
		stage.$release();
	});

	test("removes the component from a filled region and unmounts it", () => {
		const child: Child = new Child();
		parent.$c().regions().set("slot", child);

		expect(parent.$c().regions().get("slot")).toBe(child);
		expect(document.querySelectorAll('[data-testid="child"]').length).toEqual(1);

		parent.$c().regions().set("slot", null);

		expect(parent.$c().regions().get("slot")).toBeNull();
		expect(document.querySelectorAll('[data-testid="child"]').length).toEqual(0);
		expect(child.getUnmounts()).toEqual(1);
	});

	test("leaves an empty region empty without an error", () => {
		expect(() => parent.$c().regions().set("slot", null)).not.toThrow();
		expect(parent.$c().regions().get("slot")).toBeNull();
	});
});
