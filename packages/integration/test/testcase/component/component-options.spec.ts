/*
 * Copyright (c) 2018-2026 The Cydran Team <https://cydran.io/>
 * SPDX-License-Identifier: MIT
 *
 * This file is part of Cydran and is licensed under the MIT License.
 * See the LICENSE file in the package root for details.
 */

import { Component, Renderer, Stage, create } from "@cydran/cydran";
import { afterEach, beforeEach, describe, expect, test } from "@jest/globals";

class Styled extends Component {

	constructor() {
		super("<div><c-component-styles></c-component-styles><p>styled</p></div>", {
			styles: "p { color: red; }",
			metadata: { role: "demo", size: 3 },
			name: "StyledThing"
		});
	}

}

class Prefixed extends Component {

	private shown: boolean;

	private count: number;

	constructor() {
		super(
			'<div><p x-hidden="!m().shown" data-testid="text">{{m().count}}</p>' +
				'<button x-onclick="m().increment()" data-testid="button">add</button>' +
				'<span c-hidden="true" data-testid="other">other</span></div>',
			{ prefix: "x" }
		);
		this.shown = false;
		this.count = 0;
	}

	public increment(): void {
		this.count++;
	}

}

class Rendered extends Component {

	private value: string;

	constructor() {
		const renderer: Renderer = {
			render: (): HTMLElement => {
				const element: HTMLElement = document.createElement("div");
				element.innerHTML = '<span data-testid="rendered">{{m().value}}</span>';

				return element;
			}
		};

		super(renderer);
		this.value = "from a renderer";
	}

}

function byTestId(id: string): HTMLElement {
	return document.querySelector(`[data-testid="${id}"]`) as HTMLElement;
}

describe("Component options", () => {
	let stage: Stage;

	beforeEach(() => {
		document.head.innerHTML = "";
		document.body.innerHTML = "<div></div>";
	});

	afterEach(() => {
		stage.$release();
	});

	test("styles replace the c-component-styles element with a style element", () => {
		stage = create("body", { "cydran.logging.level": "WARN" });
		stage.start();
		stage.setComponent(new Styled());

		expect(document.querySelector("c-component-styles")).toBeNull();
		expect(document.querySelectorAll("body div > style").length).toEqual(1);
	});

	test("the stage adds an empty cydran-styles element to the head unless styles are disabled", () => {
		stage = create("body", { "cydran.logging.level": "WARN" });
		stage.start();

		expect(document.head.querySelectorAll("style#cydran-styles").length).toEqual(1);
		stage.$release();

		document.head.innerHTML = "";
		stage = create("body", { "cydran.logging.level": "WARN", "cydran.styles.enabled": false });
		stage.start();

		expect(document.head.querySelectorAll("style#cydran-styles").length).toEqual(0);
	});

	test("metadata and name are readable through $c()", () => {
		stage = create("body", { "cydran.logging.level": "WARN" });
		stage.start();
		const component: Styled = new Styled();
		stage.setComponent(component);

		expect(component.$c().metadata().get<string>("role")).toEqual("demo");
		expect(component.$c().metadata().get<number>("size")).toEqual(3);
		expect(component.$c().metadata().has("size")).toBe(true);
		expect(component.$c().metadata().has("missing")).toBe(false);
		expect(component.$c().getName()).toEqual("StyledThing");
		expect(component.$c().getPrefix()).toEqual("c");
	});

	test("a prefix replaces c- for behaviors and leaves c- attributes alone", () => {
		stage = create("body", { "cydran.logging.level": "WARN" });
		stage.start();
		const component: Prefixed = new Prefixed();
		stage.setComponent(component);

		expect(component.$c().getPrefix()).toEqual("x");
		expect(byTestId("text").hidden).toBe(true);
		expect(byTestId("text").textContent).toEqual("0");
		byTestId("button").click();
		expect(byTestId("text").textContent).toEqual("1");
		expect(byTestId("other").hidden).toBe(false);
		expect(byTestId("other").getAttribute("c-hidden")).toEqual("true");
	});

	test("a Renderer builds the template element", () => {
		stage = create("body", { "cydran.logging.level": "WARN" });
		stage.start();
		stage.setComponent(new Rendered());

		expect(byTestId("rendered").textContent).toEqual("from a renderer");
	});
});
