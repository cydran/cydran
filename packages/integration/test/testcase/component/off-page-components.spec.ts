/*
 * Copyright (c) 2018-2026 The Cydran Team <https://cydran.io/>
 * SPDX-License-Identifier: MIT
 *
 * This file is part of Cydran and is licensed under the MIT License.
 * See the LICENSE file in the package root for details.
 */

import { Component, Filter, ToComponents } from "@cydran/cydran";
import { afterEach, beforeEach, describe, expect, jest, test } from "@jest/globals";
import { Harness } from "@cydran/testsupport";

interface Row {

	n: string;

}

let log: string[] = [];

let lastGrand: Grand = null;

class Grand extends Component {

	public value: string;

	public rows: Row[];

	public ticks: number;

	public watched: string[];

	public messages: string[];

	private filter: Filter;

	constructor() {
		super(
			'<div><span class="value">{{m().value}}</span>' +
				'<ul c-each="m().filter.items()"><template c-type="item"><li>{{v().n}}</li></template></ul></div>'
		);
		this.value = "old";
		this.rows = [{ n: "a" }, { n: "b" }];
		this.ticks = 0;
		this.watched = [];
		this.messages = [];
		this.filter = this.$c().createFilter("m().rows").withPredicate("v().n !== 'hidden'").build();
		this.$c().onInterval(100).invoke("tick");
		this.$c().onExpressionValueChange("m().value").invoke("onValue");
		this.$c().onMessage("note").forChannel("test").invoke("onNote");
		lastGrand = this;
	}

	public tick(): void {
		this.ticks++;
	}

	public onValue(previous: string, current: string): void {
		this.watched.push(current);
	}

	public onNote(payload: string): void {
		this.messages.push(payload);
		this.value = payload;
	}

}

class Parent extends Component {

	constructor() {
		super('<div><c-region name="inner"></c-region></div>');
	}

	public onMount(): void {
		this.$c().regions().set("inner", new Grand());
	}

}

class EachItem extends Parent {}

class Holder extends Component {

	public items: Row[];

	public shown: boolean;

	constructor() {
		super(
			'<div><c-region name="slot"></c-region><c-series name="list"></c-series>' +
				'<ul c-each="m().items"><template c-type="item" c-component="eachItem"></template></ul>' +
				'<div c-if="m().shown"><c-region name="hidden"></c-region></div></div>'
		);
		this.items = [];
		this.shown = true;
	}

}

function grandText(grand: Grand): string {
	const el: HTMLElement = (
		grand as unknown as { ____internal$$cydran____: { getEl(): HTMLElement } }
	).____internal$$cydran____.getEl();

	return `${el.querySelector(".value").textContent} ${el.querySelectorAll("li").length}`;
}

function changeWhileAway(grand: Grand): void {
	grand.value = "new";
	grand.rows.push({ n: "c" });
	grand.$c().sync();
	jest.advanceTimersByTime(500);
}

describe("A component off the page", () => {
	let harness: Harness<Holder>;

	beforeEach(() => {
		log = [];
		lastGrand = null;
		jest.useFakeTimers();
		harness = new Harness<Holder>(() => new Holder(), { "cydran.logging.level": "WARN" });
		harness.registerPrototype("eachItem", EachItem);
		harness.start();
	});

	afterEach(() => {
		harness.stop();
		jest.useRealTimers();
	});

	interface Route {

		name: string;

		place: () => void;

		remove: () => void;

		placeAgain?: () => void;

	}

	function routes(): Route[] {
		const holder: () => Holder = () => harness.getComponent();
		let parent: Parent = null;
		let root: Holder = null;

		return [
			{
				name: "removed from a region",
				place: () =>
					holder()
						.$c()
						.regions()
						.set("slot", (parent = new Parent())),
				remove: () => holder().$c().regions().set("slot", null),
				placeAgain: () => holder().$c().regions().set("slot", parent)
			},
			{
				name: "removed from a series",
				place: () =>
					holder()
						.$c()
						.forSeries("list")
						.insertLast((parent = new Parent())),
				remove: () => holder().$c().forSeries("list").removeAt(0),
				placeAgain: () => holder().$c().forSeries("list").insertLast(parent)
			},
			{
				name: "a c-each item removed",
				place: () => {
					holder().items.push({ n: "item" });
					holder().$c().sync();
				},
				remove: () => {
					holder().items.pop();
					holder().$c().sync();
				}
			},
			{
				name: "the stage cleared",
				place: () => {
					root = holder();
					root.$c().regions().set("slot", new Parent());
				},
				remove: () => harness.getStage().setComponent(null),
				placeAgain: () => harness.getStage().setComponent(root)
			}
		];
	}

	for (const route of routes()) {
		describe(route.name, () => {
			test("its grandchild stops running", () => {
				route.place();
				const grand: Grand = lastGrand;
				jest.advanceTimersByTime(250);
				expect(grand.ticks).toBe(2);

				route.remove();
				changeWhileAway(grand);

				expect(grand.ticks).toBe(2);
				expect(grand.watched).toEqual([]);
				expect(grandText(grand)).toBe("old 2");
			});

			test("its grandchild reports itself unmounted and disconnected", () => {
				route.place();
				const grand: Grand = lastGrand;
				expect([grand.$c().isMounted(), grand.$c().isConnected()]).toEqual([true, true]);

				route.remove();

				expect([grand.$c().isMounted(), grand.$c().isConnected()]).toEqual([false, false]);
			});

			if (route.placeAgain) {
				test("its grandchild catches up when placed again", () => {
					route.place();
					const grand: Grand = lastGrand;
					route.remove();
					changeWhileAway(grand);

					route.placeAgain();
					jest.advanceTimersByTime(250);

					expect(grand.watched).toEqual(["new"]);
					expect(grandText(grand)).toBe("new 3");
					expect(grand.ticks).toBe(2);
					expect([grand.$c().isMounted(), grand.$c().isConnected()]).toEqual([true, true]);
				});
			}
		});
	}

	test("a message handler still runs, and the digest waits until it is placed again", () => {
		const parent: Parent = new Parent();
		harness.getComponent().$c().regions().set("slot", parent);
		const grand: Grand = lastGrand;
		harness.getComponent().$c().regions().set("slot", null);

		grand.$c().send("note", "sent").onChannel("test").toSelf();

		expect(grand.messages).toEqual(["sent"]);
		expect(grandText(grand)).toBe("old 2");

		harness.getComponent().$c().regions().set("slot", parent);

		expect(grandText(grand)).toBe("sent 2");
	});

	test("a component in a region hidden with c-if stays mounted and connected", () => {
		harness.getComponent().$c().regions().set("hidden", new Parent());
		const grand: Grand = lastGrand;

		harness.getComponent().shown = false;
		harness.getComponent().$c().sync();

		expect([grand.$c().isMounted(), grand.$c().isConnected()]).toEqual([true, true]);
	});
});

class Utility extends Component {

	public ticks: number;

	private kind: string;

	constructor(kind: string) {
		super(`<li class="${kind}">${kind}</li>`);
		this.kind = kind;
		this.ticks = 0;
		this.$c().onInterval(100).invoke("tick");
		this.$c().onMessage("ping").forChannel("test").invoke("onPing");
	}

	public onMount(): void {
		log.push(`${this.kind}:mount`);
	}

	public onUnmount(): void {
		log.push(`${this.kind}:unmount`);
	}

	public onRemount(): void {
		log.push(`${this.kind}:remount`);
	}

	public tick(): void {
		this.ticks++;
	}

	public onPing(): void {
		log.push(`${this.kind}:ping`);
	}

}

const utilities: { [kind: string]: Utility } = {};

class First extends Utility {

	constructor() {
		super("first");
		utilities.first = this;
	}

}

class Last extends Utility {

	constructor() {
		super("last");
		utilities.last = this;
	}

}

class Empty extends Utility {

	constructor() {
		super("empty");
		utilities.empty = this;
	}

}

class List extends Component {

	public items: Row[];

	constructor(items: Row[]) {
		super(
			'<ul c-each="m().items"><template c-type="item"><li>{{v().n}}</li></template>' +
				'<template c-type="first" c-component="first"></template><template c-type="last" c-component="last"></template>' +
				'<template c-type="empty" c-component="empty"></template></ul>'
		);
		this.items = items;
	}

	public ping(): void {
		this.$c().send("ping").onChannel("test").toComponents(ToComponents.DESCENDANTS);
	}

}

class FocusList extends Component {

	public items: Row[];

	constructor() {
		super(
			'<ul c-each="m().items"><template c-type="item"><li class="item">{{v().n}}</li></template>' +
				'<template c-type="empty"><li class="empty"><input class="add" /></li></template></ul>'
		);
		this.items = [];
	}

}

class ListHolder extends Component {

	constructor() {
		super('<div><c-region name="slot"></c-region></div>');
	}

}

describe("A list's empty, first, and last components", () => {
	let harness: Harness<ListHolder>;

	function mounted(): string[] {
		return ["first", "last", "empty"].filter((kind) => utilities[kind].$c().isMounted());
	}

	function start(items: Row[]): List {
		const list: List = new List(items);
		harness.getComponent().$c().regions().set("slot", list);
		log = [];

		return list;
	}

	beforeEach(() => {
		log = [];
		jest.useFakeTimers();
		harness = new Harness<ListHolder>(() => new ListHolder(), { "cydran.logging.level": "WARN" });
		harness.registerPrototype("first", First);
		harness.registerPrototype("last", Last);
		harness.registerPrototype("empty", Empty);
		harness.start();
	});

	afterEach(() => {
		harness.stop();
		jest.useRealTimers();
	});

	test("with items, first and last are mounted and empty isn't", () => {
		start([{ n: "a" }]);

		expect(mounted()).toEqual(["first", "last"]);
		jest.advanceTimersByTime(250);
		expect([utilities.first.ticks, utilities.last.ticks, utilities.empty.ticks]).toEqual([2, 2, 0]);
	});

	test("an empty list mounts only empty", () => {
		start([]);

		expect(mounted()).toEqual(["empty"]);
	});

	test("emptying and refilling the array unmounts and remounts them", () => {
		const list: List = start([{ n: "a" }]);

		list.items = [];
		list.$c().sync();
		expect(log).toEqual(expect.arrayContaining(["first:unmount", "last:unmount", "empty:mount"]));
		expect(log).toHaveLength(3);
		expect(mounted()).toEqual(["empty"]);

		log = [];
		list.items = [{ n: "b" }];
		list.$c().sync();
		expect(log).toEqual(expect.arrayContaining(["first:remount", "last:remount", "empty:unmount"]));
		expect(log).toHaveLength(3);
		expect(mounted()).toEqual(["first", "last"]);

		log = [];
		list.items = [];
		list.$c().sync();
		expect(log).toEqual(expect.arrayContaining(["first:unmount", "last:unmount", "empty:remount"]));
	});

	test("only the shown ones leave and come back with the list", () => {
		const list: List = start([{ n: "a" }]);

		harness.getComponent().$c().regions().set("slot", null);
		expect(log.sort()).toEqual(["first:unmount", "last:unmount"]);
		expect(mounted()).toEqual([]);

		log = [];
		harness.getComponent().$c().regions().set("slot", list);
		expect(log.sort()).toEqual(["first:remount", "last:remount"]);
		expect(mounted()).toEqual(["first", "last"]);
	});

	test("a hidden one still receives a message sent to the list's descendants", () => {
		const list: List = start([{ n: "a" }]);

		list.ping();

		expect(log.sort()).toEqual(["empty:ping", "first:ping", "last:ping"]);
	});

	test("empty leaves when the first item is added while it holds the focus", () => {
		const list: FocusList = new FocusList();
		harness.getComponent().$c().regions().set("slot", list);
		const input: HTMLInputElement = harness.getDocument().querySelector(".add");
		input.focus();
		expect(harness.getDocument().activeElement).toBe(input);

		list.items.push({ n: "a" });
		list.$c().sync();

		expect(harness.getDocument().querySelectorAll(".empty")).toHaveLength(0);
		expect(harness.getDocument().querySelectorAll(".item")).toHaveLength(1);
	});
});

const created: CountedItem[] = [];

class CountedItem extends Component {

	constructor() {
		super('<li class="counted">{{v().n}}</li>');
		created.push(this);
	}

	public onMount(): void {
		// Defining the hook gives the item a digest after it mounts
	}

}

class CountedList extends Component {

	public items: Row[];

	constructor() {
		super('<ul c-each="m().items"><template c-type="item" c-component="counted"></template></ul>');
		this.items = [];
	}

}

describe("A list's item components", () => {
	let harness: Harness<CountedList>;

	beforeEach(() => {
		created.length = 0;
		harness = new Harness<CountedList>(() => new CountedList(), { "cydran.logging.level": "WARN" });
		harness.registerPrototype("counted", CountedItem);
		harness.start();
	});

	afterEach(() => {
		harness.stop();
	});

	test("one is created per item when the item's component defines onMount", () => {
		const list: CountedList = harness.getComponent();

		list.items.push({ n: "a" }, { n: "b" });
		list.$c().sync();

		expect(created.length).toBe(2);
		expect(created.filter((item) => item.$c().isMounted()).length).toBe(2);
		expect(harness.getDocument().querySelectorAll(".counted")).toHaveLength(2);

		list.items.length = 0;
		list.$c().sync();

		expect(created.filter((item) => item.$c().isMounted()).length).toBe(0);
		expect(harness.getDocument().querySelectorAll(".counted")).toHaveLength(0);
	});
});
