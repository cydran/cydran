/*
 * Copyright (c) 2018-2026 The Cydran Team <https://cydran.io/>
 * SPDX-License-Identifier: MIT
 *
 * This file is part of Cydran and is licensed under the MIT License.
 * See the LICENSE file in the package root for details.
 */

import { Component } from "@cydran/cydran";
import { Harness } from "@cydran/testsupport";
import { describe, expect, test } from "@jest/globals";

/** A component whose name and visible fields count how often they are read. */
class Counting extends Component {

	public calls: number = 0;

	private nameValue: string = "a";

	private visibleValue: boolean = true;

	constructor(template: string) {
		super(template);
	}

	public get name(): string {
		this.calls++;

		return this.nameValue;
	}

	public set name(value: string) {
		this.nameValue = value;
	}

	public get visible(): boolean {
		this.calls++;

		return this.visibleValue;
	}

	public set visible(value: boolean) {
		this.visibleValue = value;
	}

}

/** How often the counted fields are read while one change is synced. */
function callsForOneChange(template: string, change: (component: Counting) => void): number {
	const harness: Harness<Counting> = new Harness<Counting>(() => new Counting(template)).start();
	const component: Counting = harness.getComponent();
	component.calls = 0;
	change(component);
	component.$c().sync();

	return component.calls;
}

const changeName: (component: Counting) => void = (component) => {
	component.name = "b";
};

const changeVisible: (component: Counting) => void = (component) => {
	component.visible = false;
};

describe("Digestion / shared mediators / evaluation counts", () => {
	test("an interpolation written three times is read as often as one written once", () => {
		const once: number = callsForOneChange("<div><p>{{m().name}}</p></div>", changeName);
		const thrice: number = callsForOneChange(
			"<div><p>{{m().name}}</p><p>{{m().name}}</p><p>{{m().name}}</p></div>",
			changeName
		);

		expect(once).toBeGreaterThan(0);
		expect(thrice).toEqual(once);
	});

	test("whitespace around the expression doesn't make another mediator", () => {
		const once: number = callsForOneChange("<div><p>{{m().name}}</p></div>", changeName);
		const spaced: number = callsForOneChange("<div><p>{{m().name}}</p><p>{{ m().name }}</p></div>", changeName);

		expect(spaced).toEqual(once);
	});

	test("c-if and c-hidden on one expression read it as often as c-hidden alone", () => {
		const once: number = callsForOneChange("<div><p c-hidden='m().visible'>x</p></div>", changeVisible);
		const both: number = callsForOneChange(
			"<div><p c-hidden='m().visible'>x</p><p c-if='m().visible'>y</p></div>",
			changeVisible
		);

		expect(once).toBeGreaterThan(0);
		expect(both).toEqual(once);
	});

	test("a [[ ]] interpolation isn't read again when the model changes", () => {
		const immutable: number = callsForOneChange("<div><p>[[m().name]]</p></div>", changeName);

		expect(immutable).toEqual(0);
	});

	test("[[ ]] beside {{ }} on the same expression is read as often as {{ }} alone", () => {
		const once: number = callsForOneChange("<div><p>{{m().name}}</p></div>", changeName);
		const both: number = callsForOneChange("<div><p>{{m().name}}</p><p>[[m().name]]</p></div>", changeName);

		expect(both).toEqual(once);
	});
});

class Repeats extends Component {

	public name: string = "a";

	public count: number = 0;

	constructor() {
		super(
			"<div><p data-testid='one'>{{m().name}}</p><p data-testid='two'>{{ m().name }}</p><p data-testid='three' title='{{m().name}}'>x</p>" +
				"<p data-testid='count'>{{m().count}}</p><p data-testid='hidden' c-hidden='m().count'>h</p></div>"
		);
	}

}

class ModelAndWatch extends Component {

	public name: string = "a";

	public seen: string[] = [];

	constructor() {
		super("<div><input data-testid='input' type='text' c-model='m().name'><p data-testid='shown'>{{m().name}}</p></div>");
		this.$c().onExpressionValueChange("m().name").invoke("onNameChange");
	}

	public onNameChange(previous: string, current: string): void {
		this.seen.push(current);
	}

}

class List extends Component {

	public items: { id: string; name: string }[] = [
		{ id: "a", name: "Alpha" },
		{ id: "b", name: "Beta" }
	];

	constructor() {
		super(
			"<ul c-each='m().items' c-each-mode='expression' c-each-expression='v().id'><template c-type='item'><li data-testid='{{v().id}}'>{{v().name}} {{v().name}}</li></template></ul>"
		);
	}

}

describe("Digestion / shared mediators / every use is updated", () => {
	test("every repeat of an expression shows the new value", () => {
		const harness: Harness<Repeats> = new Harness<Repeats>(() => new Repeats()).start();
		harness.getComponent().name = "b";
		harness.getComponent().$c().sync();

		harness.forTestId("one").expect().textContent().toEqual("b");
		harness.forTestId("two").expect().textContent().toEqual("b");
		expect(harness.forTestId("three").get<HTMLElement>().getAttribute("title")).toEqual("b");
	});

	test("text and c-hidden on one expression keep their own value types", () => {
		const harness: Harness<Repeats> = new Harness<Repeats>(() => new Repeats()).start();

		harness.forTestId("count").expect().textContent().toEqual("0");
		expect(harness.forTestId("hidden").get<HTMLElement>().hidden).toBe(false);

		harness.getComponent().count = 3;
		harness.getComponent().$c().sync();

		harness.forTestId("count").expect().textContent().toEqual("3");
		expect(harness.forTestId("hidden").get<HTMLElement>().hidden).toBe(true);
	});

	test("c-model and a watch on one expression both see typed input", () => {
		const harness: Harness<ModelAndWatch> = new Harness<ModelAndWatch>(() => new ModelAndWatch()).start();
		harness.forTestId("input").replaceText("typed");

		expect(harness.getComponent().name).toEqual("typed");
		expect(harness.forTestId("input").get<HTMLInputElement>().value).toEqual("typed");
		harness.forTestId("shown").expect().textContent().toEqual("typed");
		expect(harness.getComponent().seen).toEqual(["typed"]);
	});

	test("c-each items keep their own values", () => {
		const harness: Harness<List> = new Harness<List>(() => new List()).start();
		harness.getComponent().items[1].name = "Bravo";
		harness.getComponent().$c().sync();

		harness.forTestId("a").expect().textContent().toEqual("Alpha Alpha");
		harness.forTestId("b").expect().textContent().toEqual("Bravo Bravo");
	});
});
