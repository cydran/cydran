/*
 * Copyright (c) 2018-2027 The Cydran Team <https://cydran.io/>
 * SPDX-License-Identifier: MIT
 *
 * This file is part of Cydran and is licensed under the MIT License.
 * See the LICENSE file in the package root for details.
 */

import Harness from "harness/Harness";
import { test, describe, expect, afterEach } from "@jest/globals";
import { Component } from "@cydran/cydran";

const FORM_TEMPLATE: string = `<div>
	<label><input type="checkbox" c-checked="m().news"> News</label>
	<label><input type="checkbox" c-checked="m().terms"> Terms</label>
	<ul><li>One</li><li>Two</li></ul>
</div>`;

class FormComponent extends Component {

	public news: boolean = true;

	public terms: boolean = true;

	constructor() {
		super(FORM_TEMPLATE);
	}

}

describe("Harness", () => {
	test("Multiple Resets", () => {
		const harness: Harness<Component> = new Harness<Component>();
		console.log("Starting Harness");
		harness.start();
		console.log("Resetting Harness 0");
		harness.reset();
		console.log("Resetting Harness 1");
		harness.reset();
		console.log("Resetting Harness 2");
		harness.reset();
	});
});

describe("Harness operations", () => {
	let harness: Harness<FormComponent> = null;

	afterEach(() => {
		harness.stop();
	});

	test("find() resolves to the matching element", async () => {
		harness = new Harness<FormComponent>(() => new FormComponent()).start();
		const element: HTMLLIElement = await harness.forText("Two").find<HTMLLIElement>();

		expect(element.tagName).toEqual("LI");
		expect(element.textContent).toEqual("Two");
	});

	test("findAll() resolves to every matching element", async () => {
		harness = new Harness<FormComponent>(() => new FormComponent()).start();
		const elements: HTMLElement[] = await harness.forRole("listitem").findAll();

		expect(elements.map((element: HTMLElement) => element.textContent)).toEqual(["One", "Two"]);
	});

	test("setCheckedState() takes the state first and the options last", () => {
		harness = new Harness<FormComponent>(() => new FormComponent()).start();
		harness.forRole("checkbox").setCheckedState(false, { name: "Terms" });

		expect(harness.getComponent().terms).toEqual(false);
		expect(harness.getComponent().news).toEqual(true);
	});
});

// Never called: these lines only have to fail to type-check. A @ts-expect-error that no longer finds an error fails the
// test run, so the declarations can't drift back.
export function wrongUses(harness: Harness<FormComponent>): void {
	// @ts-expect-error The find() method returns a promise, not an element
	const element: HTMLElement = harness.forText("Two").find();

	// @ts-expect-error The findAll() method returns a promise, not an array
	const elements: HTMLElement[] = harness.forRole("listitem").findAll();

	// @ts-expect-error The setCheckedState() method needs the state
	harness.forRole("checkbox").setCheckedState();

	console.log(element, elements);
}
