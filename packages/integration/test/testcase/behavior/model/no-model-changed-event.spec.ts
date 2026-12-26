/*
 * Copyright (c) 2018-2026 The Cydran Team <https://cydran.io/>
 * SPDX-License-Identifier: MIT
 *
 * This file is part of Cydran and is licensed under the MIT License.
 * See the LICENSE file in the package root for details.
 */

import { CYDRAN_CHANNEL, Component } from "@cydran/cydran";
import { Harness } from "@cydran/testsupport";
import { afterEach, beforeEach, describe, expect, test } from "@jest/globals";

const TEMPLATE: string = `<div>
	<input type="text" c-model="m().name" data-testid="name">
	<input type="radio" name="choice" value="a" c-model="m().choice" data-testid="choice-a">
	<input type="radio" name="choice" value="b" c-model="m().choice" data-testid="choice-b">
	<textarea c-model="m().text" data-testid="text"></textarea>
</div>`;

class Inputs extends Component {

	public name: string = "Alpha";

	public choice: string = "a";

	public text: string = "First";

	public inputOnCydran: number = 0;

	public inputOnDefault: number = 0;

	constructor() {
		super(TEMPLATE);
		this.$c().onMessage("input").forChannel(CYDRAN_CHANNEL).invoke("onInputOnCydran");
		this.$c().onMessage("input").invoke("onInputOnDefault");
	}

	public update(name: string, choice: string, text: string): void {
		this.name = name;
		this.choice = choice;
		this.text = text;
		this.$c().sync();
	}

	public onInputOnCydran(): void {
		this.inputOnCydran++;
	}

	public onInputOnDefault(): void {
		this.inputOnDefault++;
	}

}

const FORM_TEMPLATE: string = `<div>
	<form>
		<input type="text" c-model="m().value" value="Default" data-testid="field">
	</form>
</div>`;

class FormHolder extends Component {

	public value: string = "Start";

	constructor() {
		super(FORM_TEMPLATE);
	}

}

describe("c-model and the messages Cydran sends itself", () => {
	let harness: Harness<Inputs>;

	let modelChanged: number;

	const countModelChanged = (): void => {
		modelChanged++;
	};

	beforeEach(() => {
		modelChanged = 0;
		harness = new Harness<Inputs>(() => new Inputs());
		harness.getDocument().addEventListener("modelChanged", countModelChanged);
		harness.start();
	});

	afterEach(() => {
		harness.getDocument().removeEventListener("modelChanged", countModelChanged);
		harness.stop();
	});

	test("mounting dispatches no modelChanged event", () => {
		expect(harness.forTestId("name").get<HTMLInputElement>().value).toEqual("Alpha");
		expect(harness.forTestId("choice-a").get<HTMLInputElement>().checked).toEqual(true);
		expect(harness.forTestId("text").get<HTMLTextAreaElement>().value).toEqual("First");
		expect(modelChanged).toEqual(0);
	});

	test("a model change dispatches no modelChanged event", () => {
		harness.getComponent().update("Beta", "b", "Second");

		expect(harness.forTestId("name").get<HTMLInputElement>().value).toEqual("Beta");
		expect(harness.forTestId("choice-b").get<HTMLInputElement>().checked).toEqual(true);
		expect(harness.forTestId("text").get<HTMLTextAreaElement>().value).toEqual("Second");
		expect(modelChanged).toEqual(0);
	});

	test("input from the user dispatches no modelChanged event", () => {
		harness.forTestId("name").replaceText("Gamma");
		harness.forTestId("choice-b").setCheckedState(true);
		harness.forTestId("text").replaceText("Third");

		expect(harness.getComponent().name).toEqual("Gamma");
		expect(harness.getComponent().choice).toEqual("b");
		expect(harness.getComponent().text).toEqual("Third");
		expect(modelChanged).toEqual(0);
	});

	test("an input event reaches c-model on the dom channel only", () => {
		harness.forTestId("name").replaceText("Delta");

		expect(harness.getComponent().name).toEqual("Delta");
		expect(harness.getComponent().inputOnCydran).toEqual(0);
		expect(harness.getComponent().inputOnDefault).toEqual(0);
	});
});

describe("Form reset still reaches c-model", () => {
	test("a reset sends cydran:behavior:form:reset to the control and restores its default", () => {
		const harness: Harness<FormHolder> = new Harness<FormHolder>(() => new FormHolder()).start();
		const targets: EventTarget[] = [];
		const record = (event: Event): void => {
			targets.push(event.target);
		};

		harness.getDocument().addEventListener("cydran:behavior:form:reset", record);
		harness.forTestId("field").replaceText("Changed");
		expect(harness.getComponent().value).toEqual("Changed");

		harness.getDocument().querySelector("form").reset();

		expect(targets).toEqual([harness.forTestId("field").get()]);
		expect(harness.getComponent().value).toEqual("Default");
		harness.getDocument().removeEventListener("cydran:behavior:form:reset", record);
		harness.stop();
	});
});
