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

interface Item {

	id: string;

}

type Order = "c-model first" | "c-each first";

const ORDERS: Order[] = ["c-model first", "c-each first"];

const EACH_ATTRIBUTES: string = `c-each="m().items" c-each-mode="expression" c-each-expression="v().id"`;

const ITEM_TEMPLATE: string = `<template c-type="item"><option value="{{v().id}}">{{v().id}}</option></template>`;

function createTemplate(order: Order, field: string, multiple: boolean, first: string): string {
	const modelAttribute: string = `c-model="m().${field}"`;
	const attributes: string =
		order === "c-model first" ? `${modelAttribute} ${EACH_ATTRIBUTES}` : `${EACH_ATTRIBUTES} ${modelAttribute}`;
	const firstTemplate: string = first === null ? "" : `<template c-type="first">${first}</template>`;

	return `<div><select data-testid="select" ${multiple ? "multiple " : ""}${attributes}>${firstTemplate}${ITEM_TEMPLATE}</select></div>`;
}

function toItems(ids: string[]): Item[] {
	return ids.map((id: string) => ({ id: id }));
}

class SingleSelect extends Component {

	public items: Item[];

	public choice: string;

	constructor(order: Order, ids: string[], choice: string, first: string = null) {
		super(createTemplate(order, "choice", false, first));
		this.items = toItems(ids);
		this.choice = choice;
	}

	public update(ids: string[], choice: string): void {
		this.items = toItems(ids);
		this.choice = choice;
		this.$c().sync();
	}

}

class MultipleSelect extends Component {

	public items: Item[];

	public choices: string[];

	constructor(order: Order, ids: string[], choices: string[]) {
		super(createTemplate(order, "choices", true, null));
		this.items = toItems(ids);
		this.choices = choices;
	}

	public setItems(ids: string[]): void {
		this.items = toItems(ids);
		this.$c().sync();
	}

}

function start<C extends Component>(factory: () => C): Harness<C> {
	return new Harness<C>(factory).start();
}

function selectOf(harness: Harness<Component>): HTMLSelectElement {
	return harness.forTestId("select").get<HTMLSelectElement>();
}

function selectedValues(harness: Harness<Component>): string[] {
	return Array.from(selectOf(harness).selectedOptions).map((option: HTMLOptionElement) => option.value);
}

describe.each(ORDERS)("Behaviors / Model / select with c-each, %s", (order: Order) => {
	test("selects the model's option at mount", () => {
		const harness: Harness<SingleSelect> = start(() => new SingleSelect(order, ["a", "b", "c"], "b"));

		expect(selectOf(harness).value).toEqual("b");
		expect(harness.getComponent().choice).toEqual("b");
	});

	test("selects the model's option when the options arrive after mount", () => {
		const harness: Harness<SingleSelect> = start(() => new SingleSelect(order, [], "b"));
		harness.getComponent().update(["a", "b", "c"], "b");

		expect(selectOf(harness).value).toEqual("b");
		expect(harness.getComponent().choice).toEqual("b");
	});

	test("selects the model's option when the items and the value change in one digest", () => {
		const harness: Harness<SingleSelect> = start(() => new SingleSelect(order, ["a", "b"], "a"));
		harness.getComponent().update(["c", "d"], "d");

		expect(selectOf(harness).value).toEqual("d");
		expect(harness.getComponent().choice).toEqual("d");
	});

	test("keeps the model's option selected when the items are reordered", () => {
		const harness: Harness<SingleSelect> = start(() => new SingleSelect(order, ["a", "b", "c"], "b"));
		harness.getComponent().update(["c", "b", "a"], "b");

		expect(selectOf(harness).value).toEqual("b");
		expect(harness.getComponent().choice).toEqual("b");
	});

	test("selects nothing and keeps the model when no option matches", () => {
		const harness: Harness<SingleSelect> = start(() => new SingleSelect(order, ["a", "b"], "x"));

		expect(selectOf(harness).selectedIndex).toEqual(-1);
		expect(harness.getComponent().choice).toEqual("x");
	});

	test("selects nothing and keeps the model when the selected item is removed", () => {
		const harness: Harness<SingleSelect> = start(() => new SingleSelect(order, ["a", "b", "c"], "b"));
		harness.getComponent().update(["a", "c"], "b");

		expect(selectOf(harness).selectedIndex).toEqual(-1);
		expect(harness.getComponent().choice).toEqual("b");
	});

	test("selects a placeholder with an empty value while the model is empty", () => {
		const placeholder: string = `<option value="" disabled>Select One...</option>`;
		const harness: Harness<SingleSelect> = start(() => new SingleSelect(order, ["a", "b"], "", placeholder));

		expect(selectOf(harness).selectedIndex).toEqual(0);
		expect(selectOf(harness).value).toEqual("");
		expect(harness.getComponent().choice).toEqual("");
	});

	test("selects nothing for a placeholder without a value while the model is empty", () => {
		const placeholder: string = `<option disabled selected>Select One...</option>`;
		const harness: Harness<SingleSelect> = start(() => new SingleSelect(order, ["a", "b"], "", placeholder));

		expect(selectOf(harness).selectedIndex).toEqual(-1);
		expect(harness.getComponent().choice).toEqual("");
	});

	test("selects the model's options of a multiple select at mount", () => {
		const harness: Harness<MultipleSelect> = start(() => new MultipleSelect(order, ["a", "b", "c"], ["a", "c"]));

		expect(selectedValues(harness)).toEqual(["a", "c"]);
		expect(harness.getComponent().choices).toEqual(["a", "c"]);
	});

	test("selects the model's options of a multiple select when the options arrive after mount", () => {
		const harness: Harness<MultipleSelect> = start(() => new MultipleSelect(order, [], ["b"]));
		harness.getComponent().setItems(["a", "b", "c"]);

		expect(selectedValues(harness)).toEqual(["b"]);
		expect(harness.getComponent().choices).toEqual(["b"]);
	});
});
