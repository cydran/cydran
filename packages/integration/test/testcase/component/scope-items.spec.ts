/*
 * Copyright (c) 2018-2026 The Cydran Team <https://cydran.io/>
 * SPDX-License-Identifier: MIT
 *
 * This file is part of Cydran and is licensed under the MIT License.
 * See the LICENSE file in the package root for details.
 */

import { Component, Context, argumentsBuilder } from "@cydran/cydran";
import { describe, expect, test } from "@jest/globals";
import { Harness } from "@cydran/testsupport";

class Greeting extends Component {

	constructor() {
		super("<p>{{ s().greeting }}</p>");
	}

}

class Holder extends Component {

	constructor() {
		super("<div><c-region name='slot'></c-region></div>");
	}

}

class List extends Component {

	public items: { id: string }[] = [{ id: "a" }, { id: "b" }, { id: "c" }];

	constructor() {
		super("<ul c-each='m().items'><template c-type='item'><li>{{ s().greeting }}</li></template></ul>");
	}

}

class OwnGreeting extends Component {

	constructor() {
		super("<p>{{ s().greeting }}</p>");
	}

	public onMount(): void {
		this.$c().scope().add("greeting", "mine");
	}

}

class Service {

	public greeting: unknown;

	constructor(greeting: unknown) {
		this.greeting = greeting;
	}

}

function textOf(harness: Harness<Component>, selector: string): string[] {
	return Array.from(harness.getDocument().querySelectorAll(selector)).map((el: Element) => el.textContent);
}

describe("Scope items added after start", () => {
	test("an item added to the root context after start reaches the root component", () => {
		const harness: Harness<Greeting> = new Harness(() => new Greeting());
		harness.start();
		expect(textOf(harness, "p")).toEqual([""]);

		harness.getStage().getContext().getScope().add("greeting", "hello");
		harness.getComponent().$c().sync();

		expect(textOf(harness, "p")).toEqual(["hello"]);
		harness.stop();
	});

	test("an item removed after start is no longer shown", () => {
		const harness: Harness<Greeting> = new Harness(() => new Greeting());
		harness.getContext().getScope().add("greeting", "hello");
		harness.start();
		expect(textOf(harness, "p")).toEqual(["hello"]);

		harness.getContext().getScope().remove("greeting");
		harness.getComponent().$c().sync();

		expect(textOf(harness, "p")).toEqual([""]);
		harness.stop();
	});

	test("an item added to the root context after start reaches a component of a child context", () => {
		const harness: Harness<Holder> = new Harness(() => new Holder());
		const child: Context = harness.getContext().addChild("admin", (context: Context) => {
			context.registerPrototype("greeting", Greeting);
		});
		harness.start();
		const greeting: Greeting = child.getObject("greeting");
		harness.getComponent().$c().regions().set("slot", greeting);
		expect(greeting.$c().getContext()).toBe(child);

		harness.getContext().getScope().add("greeting", "hello");
		greeting.$c().sync();

		expect(textOf(harness, "p")).toEqual(["hello"]);
		harness.stop();
	});

	test("an item added after start reaches every c-each item", () => {
		const harness: Harness<List> = new Harness(() => new List());
		harness.start();
		expect(textOf(harness, "li")).toEqual(["", "", ""]);

		harness.getContext().getScope().add("greeting", "hello");
		harness.getComponent().$c().sync();

		expect(textOf(harness, "li")).toEqual(["hello", "hello", "hello"]);
		harness.stop();
	});

	test("a component's own item wins over one added to its context after start", () => {
		const harness: Harness<OwnGreeting> = new Harness(() => new OwnGreeting());
		harness.start();
		expect(textOf(harness, "p")).toEqual(["mine"]);

		harness.getContext().getScope().add("greeting", "root");
		harness.getComponent().$c().sync();

		expect(textOf(harness, "p")).toEqual(["mine"]);
		harness.stop();
	});
});

describe("withScopeItem", () => {
	function createService(rootItem: string | null, childItem: string | null): Service {
		const harness: Harness<Component> = new Harness();

		if (rootItem !== null) {
			harness.getContext().getScope().add("greeting", rootItem);
		}

		const child: Context = harness.getContext().addChild("admin", (context: Context) => {
			context.registerPrototype("service", Service, argumentsBuilder().withScopeItem("greeting").build());

			if (childItem !== null) {
				context.getScope().add("greeting", childItem);
			}
		});

		return child.getObject("service");
	}

	test("an item added to a parent context is injected", () => {
		expect(createService("hello", null).greeting).toBe("hello");
	});

	test("the item of the context the object is created in wins", () => {
		expect(createService("hello", "child").greeting).toBe("child");
	});

	test("an item no context has is injected as null", () => {
		expect(createService(null, null).greeting).toBeNull();
	});
});
