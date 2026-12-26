/*
 * Copyright (c) 2018-2026 The Cydran Team <https://cydran.io/>
 * SPDX-License-Identifier: MIT
 *
 * This file is part of Cydran and is licensed under the MIT License.
 * See the LICENSE file in the package root for details.
 */

import { AbstractValueBehavior, CYDRAN_CHANNEL, Component, Context, Events, ModelValue, Stage, create } from "@cydran/cydran";
import { afterEach, beforeEach, describe, expect, test } from "@jest/globals";

const QUIET = { "cydran.logging.level": "WARN" };

interface ShoutParams {

	suffix: string;

}

class ShoutBehavior extends AbstractValueBehavior<string, HTMLElement, ShoutParams> {

	constructor() {
		super();
		this.setReducerFn((input: ModelValue) => String(input ?? ""));
		this.setDefaults({ suffix: "" });
		this.setValidations({ suffix: [] });
	}

	protected onChange(previous: string, current: string): void {
		this.getEl().textContent = current.toUpperCase() + this.getParams().suffix;
	}

}

class UndeclaredShoutBehavior extends AbstractValueBehavior<string, HTMLElement, ShoutParams> {

	constructor() {
		super();
		this.setReducerFn((input: ModelValue) => String(input ?? ""));
		this.setDefaults({ suffix: "" });
	}

	protected onChange(previous: string, current: string): void {
		this.getEl().textContent = current.toUpperCase() + this.getParams().suffix;
	}

}

class Page extends Component {

	public word: string = "hello";

	public events: string[] = [];

	public received: unknown[] = [];

	constructor() {
		super('<div><p c-shout="m().word" c-shout-suffix="!"></p><c-region name="slot"></c-region></div>');
		this.$c().onMessage(Events.AFTER_CHILD_ADDED).forChannel(CYDRAN_CHANNEL).invoke("onChildAdded");
		this.$c().onMessage("ping").forChannel("app").invoke("onPing");
	}

	public onChildAdded(payload: { name: string }): void {
		this.events.push("added:" + payload.name);
	}

	public onPing(payload: unknown): void {
		this.received.push(payload);
		this.word = "pinged";
	}

}

class Child extends Component {

	constructor() {
		super("<span>child</span>");
	}

}

describe("Custom behaviors and component messages", () => {
	let stage: Stage = null as unknown as Stage;

	let page: Page = null as unknown as Page;

	beforeEach(() => {
		document.body.innerHTML = "<div></div>";
		page = new Page();
		stage = create("body", QUIET, (context: Context) => {
			context.registerPrototype("cydran:behavior:shout:*", ShoutBehavior);
		});
		stage.addInitializer({}, (s: Stage) => s.setComponent(page));
		stage.start();
	});

	afterEach(() => {
		stage.$release();
	});

	test("a behavior registered as cydran:behavior:<name>:* handles c-<name> and its parameters", () => {
		expect(document.querySelector("p").textContent).toBe("HELLO!");
		page.word = "bye";
		page.$c().sync();
		expect(document.querySelector("p").textContent).toBe("BYE!");
	});

	test("a parameter not declared with setValidations is not read", () => {
		document.body.innerHTML = "<div></div>";
		stage.$release();
		stage = create("body", QUIET, (context: Context) => {
			context.registerPrototype("cydran:behavior:shout:*", UndeclaredShoutBehavior);
		});
		stage.addInitializer({}, (s: Stage) => s.setComponent(new Page()));
		stage.start();
		expect(document.querySelector("p").textContent).toBe("HELLO");
	});

	test("Events messages arrive without a channel", () => {
		page.$c().regions().set("slot", new Child());
		expect(page.events).toEqual(["added:slot"]);
	});

	test("toSelf delivers a message to the component's own handler and digests", () => {
		page.$c().send("ping", { n: 1 }).onChannel("app").toSelf();
		expect(page.received).toEqual([{ n: 1 }]);
		expect(document.querySelector("p").textContent).toBe("PINGED!");
	});
});
