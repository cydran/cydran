/*
 * Copyright (c) 2018-2026 The Cydran Team <https://cydran.io/>
 * SPDX-License-Identifier: MIT
 *
 * This file is part of Cydran and is licensed under the MIT License.
 * See the LICENSE file in the package root for details.
 */

import "context/GlobalContextImpl";
import Component from "component/Component";
import StageImpl from "stage/StageImpl";
import { BEHAVIOR_EACH_RENDERED } from "CydranConstants";
import { afterEach, beforeEach, describe, expect, test } from "@jest/globals";

class SingleSelect extends Component {

	public choice: string;

	constructor() {
		super(`<select c-model="m().choice"><option value="a">a</option><option value="b">b</option></select>`);
		this.choice = "b";
	}

}

class MultipleSelect extends Component {

	public choices: string[];

	constructor() {
		super(
			`<select multiple c-model="m().choices"><option value="a">a</option><option value="b">b</option><option value="c">c</option></select>`
		);
		this.choices = ["a", "c"];
	}

}

function selectOf(component: Component): HTMLSelectElement {
	return component.$c().getEl() as HTMLSelectElement;
}

function announceRendered(component: Component): void {
	selectOf(component).dispatchEvent(new CustomEvent(BEHAVIOR_EACH_RENDERED, { bubbles: true }));
}

describe("MultiSelectValueModelBehavior", () => {
	let stage: StageImpl = null;

	beforeEach(() => {
		document.body.innerHTML = "<div id='app'></div>";
		stage = new StageImpl("#app", { "cydran.startup.synchronous": true });
		stage.start();
	});

	afterEach(() => {
		stage.$release();
	});

	test("applies the model again when the options are rendered, without writing to the model", () => {
		const component: SingleSelect = new SingleSelect();
		stage.setComponent(component);
		selectOf(component).value = "a";

		announceRendered(component);

		expect(selectOf(component).value).toEqual("b");
		expect(component.choice).toEqual("b");
	});

	test("applies the model again to a multiple select when the options are rendered, without writing to the model", () => {
		const component: MultipleSelect = new MultipleSelect();
		stage.setComponent(component);
		Array.from(selectOf(component).options).forEach((option: HTMLOptionElement) => {
			option.selected = false;
		});

		announceRendered(component);

		expect(Array.from(selectOf(component).selectedOptions).map((option: HTMLOptionElement) => option.value)).toEqual([
			"a",
			"c"
		]);
		expect(component.choices).toEqual(["a", "c"]);
	});
});
