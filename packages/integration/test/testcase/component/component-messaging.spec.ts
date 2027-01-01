/*
 * Copyright (c) 2018-2027 The Cydran Team <https://cydran.io/>
 * SPDX-License-Identifier: MIT
 *
 * This file is part of Cydran and is licensed under the MIT License.
 * See the LICENSE file in the package root for details.
 */

import { AbstractBehavior, Component, ToComponents } from "@cydran/cydran";
import { Harness } from "@cydran/testsupport";
import { afterEach, beforeEach, describe, expect, test } from "@jest/globals";

/*
 * Sends with toComponents(...) over a tree of components in regions, a series, and both forms of c-each, and checks
 * which components receive the message, and how often.
 */

let received: string[] = [];

let senders: PingBehavior[] = [];

function record(label: string, payload: unknown): void {
	received.push(`${label}:${payload}`);
}

abstract class Node extends Component {

	constructor(template: string) {
		super(template);
		this.$c().onMessage("ping").forChannel("test").invoke("onPing");
	}

	public onPing(payload: unknown): void {
		record(this.label(), payload);
	}

	public ping(propagation: ToComponents): void {
		this.$c().send("ping", "x").onChannel("test").toComponents(propagation);
	}

	protected abstract label(): string;

}

/** Sends from its component when told to, and records any message it hears itself. */
class PingBehavior extends AbstractBehavior<unknown, HTMLElement, unknown> {

	public onMount(): void {
		senders.push(this);
		this.on("ping").forChannel("test").invoke("onPing");
	}

	public getName(): string {
		return this.getEl().getAttribute("data-name");
	}

	public fire(propagation: ToComponents): void {
		this.send("ping", "b").onChannel("test").toComponents(propagation);
	}

	public onPing(payload: unknown): void {
		record("behavior", payload);
	}

}

class Item extends Node {

	constructor() {
		super("<li>{{v().name}}</li>");
	}

	protected label(): string {
		return this.$c().getValue<{ name: string }>().name;
	}

}

class First extends Node {

	constructor() {
		super("<li>first</li>");
	}

	protected label(): string {
		return "first";
	}

}

class Last extends Node {

	constructor() {
		super("<li>last</li>");
	}

	protected label(): string {
		return "last";
	}

}

class Empty extends Node {

	constructor() {
		super("<li>empty</li>");
	}

	protected label(): string {
		return "empty";
	}

}

class Leaf extends Node {

	private name: string;

	constructor(name: string) {
		super(`<div><p c-ping="m().name" data-name="${name}">{{m().name}}</p></div>`);
		this.name = name;
	}

	protected label(): string {
		return this.name;
	}

}

/** A component in a region of the app, with a region of its own and a c-each. */
class Middle extends Node {

	public names: { id: string; name: string }[] = [
		{ id: "m1", name: "middle-item-1" },
		{ id: "m2", name: "middle-item-2" }
	];

	constructor() {
		super(`<div>
			<c-region name="inner"></c-region>
			<ul c-each="m().names" c-each-mode="none">
				<template c-type="item" c-component="item"></template>
			</ul>
		</div>`);
	}

	protected label(): string {
		return "middle";
	}

}

class App extends Node {

	public items: { id: string; name: string }[] = [
		{ id: "a1", name: "item-1" },
		{ id: "a2", name: "item-2" }
	];

	public others: { id: string; name: string }[] = [{ id: "o1", name: "other-1" }];

	public none: { id: string; name: string }[] = [];

	constructor() {
		super(`<div>
			<p c-ping="m().items" data-name="app">app</p>
			<c-region name="main"></c-region>
			<c-series name="list"></c-series>
			<ul c-each="m().items" c-each-mode="none">
				<template c-type="first" c-component="first"></template>
				<template c-type="last" c-component="last"></template>
				<template c-type="empty" c-component="empty"></template>
				<template c-type="item" c-component="item"></template>
			</ul>
			<ol>
				<c-each items="m().others" mode="none">
					<template c-type="item" c-component="item"></template>
				</c-each>
			</ol>
		</div>`);
	}

	public onMount(): void {
		const middle: Middle = new Middle();
		this.$c().regions().set("main", middle);
		middle.$c().regions().set("inner", new Leaf("leaf"));
		this.$c().forSeries("list").insertLast(new Leaf("member"));
	}

	protected label(): string {
		return "app";
	}

}

/** The tree: app -> region main: middle -> region inner: leaf, c-each: middle-item-1, middle-item-2;
 *  app -> series list: member; app -> c-each: item-1, item-2, first, last, empty; app -> <c-each>: other-1 */
describe("Component messaging", () => {
	let harness: Harness<App> = null;

	beforeEach(() => {
		received = [];
		senders = [];
		harness = new Harness<App>(() => new App());
		harness.registerPrototype("item", Item);
		harness.registerPrototype("first", First);
		harness.registerPrototype("last", Last);
		harness.registerPrototype("empty", Empty);
		harness.registerPrototype("cydran:behavior:ping:*", PingBehavior);
		harness.start();
		received = [];
	});

	afterEach(() => {
		harness.stop();
	});

	function app(): App {
		return harness.getComponent();
	}

	function middle(): Middle {
		return app().$c().regions().get<Middle>("main");
	}

	function leaf(): Leaf {
		return middle().$c().regions().get<Leaf>("inner");
	}

	function sorted(): string[] {
		return received.slice().sort();
	}

	test("IMMEDIATE_CHILDREN reaches region, series, and both c-each forms, with first, last, and empty", () => {
		app().ping(ToComponents.IMMEDIATE_CHILDREN);

		expect(sorted()).toEqual(
			["empty:x", "first:x", "item-1:x", "item-2:x", "last:x", "member:x", "middle:x", "other-1:x"].sort()
		);
	});

	test("DESCENDANTS reaches every level but not the sender", () => {
		app().ping(ToComponents.DESCENDANTS);

		expect(sorted()).toEqual(
			[
				"empty:x",
				"first:x",
				"item-1:x",
				"item-2:x",
				"last:x",
				"leaf:x",
				"member:x",
				"middle:x",
				"middle-item-1:x",
				"middle-item-2:x",
				"other-1:x"
			].sort()
		);
	});

	test("PARENT reaches the parent only", () => {
		leaf().ping(ToComponents.PARENT);

		expect(sorted()).toEqual(["middle:x"]);
	});

	test("PARENTS reaches every ancestor up to the stage's component", () => {
		leaf().ping(ToComponents.PARENTS);

		expect(sorted()).toEqual(["app:x", "middle:x"]);
	});

	test("ROOT reaches the stage's component only", () => {
		leaf().ping(ToComponents.ROOT);

		expect(sorted()).toEqual(["app:x"]);
	});

	test("GLOBALLY reaches every component once, the sender included", () => {
		leaf().ping(ToComponents.GLOBALLY);

		expect(sorted()).toEqual(
			[
				"app:x",
				"empty:x",
				"first:x",
				"item-1:x",
				"item-2:x",
				"last:x",
				"leaf:x",
				"member:x",
				"middle:x",
				"middle-item-1:x",
				"middle-item-2:x",
				"other-1:x"
			].sort()
		);
	});

	test("a behavior sends from its component", () => {
		senders.find((behavior: PingBehavior) => behavior.getName() === "leaf").fire(ToComponents.PARENT);

		expect(sorted()).toEqual(["middle:b"]);
	});

	test("behaviors are not reached", () => {
		app().ping(ToComponents.DESCENDANTS);

		expect(received).not.toContain("behavior:x");
	});

	test("a c-each item added later is a child", () => {
		app().items.push({ id: "a3", name: "item-3" });
		app().$c().sync();
		received = [];
		app().ping(ToComponents.IMMEDIATE_CHILDREN);

		expect(received.filter((entry: string) => entry.startsWith("item-")).sort()).toEqual(["item-1:x", "item-2:x", "item-3:x"]);
	});
});
