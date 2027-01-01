/*
 * Copyright (c) 2018-2027 The Cydran Team <https://cydran.io/>
 * SPDX-License-Identifier: MIT
 *
 * This file is part of Cydran and is licensed under the MIT License.
 * See the LICENSE file in the package root for details.
 */

import { Component, Nestable } from "@cydran/cydran";
import { afterEach, beforeEach, describe, expect, jest, test } from "@jest/globals";
import { Harness } from "@cydran/testsupport";

let log: string[] = [];

function count(entry: string): number {
	return log.filter((item) => item === entry).length;
}

class Node extends Component {

	private name: string;

	private text: string;

	constructor(name: string) {
		super(
			`<div data-name="${name}"><span>{{m().text}}</span><c-region name="inner"></c-region>` +
				'<c-series name="s"></c-series></div>'
		);
		this.name = name;
		this.text = "old";
	}

	public onMount(): void {
		log.push(`${this.name}:mount`);
	}

	public onUnmount(): void {
		log.push(`${this.name}:unmount`);
	}

	public onRemount(): void {
		log.push(`${this.name}:remount`);
	}

	public setText(text: string): void {
		this.text = text;
	}

}

class Root extends Node {

	constructor() {
		super("root");
	}

}

class Holder extends Component {

	constructor() {
		super('<div><c-region name="slot"></c-region><c-region name="other"></c-region><c-series name="list"></c-series></div>');
	}

}

class Ticker extends Node {

	private ticks: number;

	constructor() {
		super("ticker");
		this.ticks = 0;
		this.$c().onInterval(100).invoke("tick");
	}

	public tick(): void {
		this.ticks++;
	}

	public getTicks(): number {
		return this.ticks;
	}

	public resetTicks(): void {
		this.ticks = 0;
	}

}

class Probe extends Node {

	private seen: boolean[];

	constructor() {
		super("probe");
		this.seen = [];
	}

	public onUnmount(): void {
		this.seen.push((this.$c().regions().get("inner") as Nestable).$c().isMounted());
	}

	public onRemount(): void {
		this.seen.push((this.$c().regions().get("inner") as Nestable).$c().isMounted());
	}

	public getSeen(): boolean[] {
		return this.seen;
	}

}

class EachHolder extends Component {

	private items: { name: string }[];

	constructor() {
		super('<div><ul c-each="m().items"><template c-type="item" c-component="eachItem"></template></ul></div>');
		this.items = [{ name: "a" }, { name: "b" }];
	}

}

class EachItem extends Node {

	constructor() {
		super("item");
	}

	public onMount(): void {
		super.onMount();
		this.$c().regions().set("inner", new Node("itemchild"));
	}

}

class IfHolder extends Component {

	private shown: boolean;

	constructor() {
		super('<div><div c-if="m().shown"><c-region name="r"></c-region></div></div>');
		this.shown = true;
	}

	public hide(): void {
		this.shown = false;
	}

}

describe("Descendants of a component that leaves the page", () => {
	let harness: Harness<Holder>;
	let holder: Holder;
	let child: Node;
	let grand: Node;
	let great: Node;

	function text(component: Nestable): string {
		return ((component.$c().getEl() as HTMLElement).querySelector("span") as HTMLElement).textContent as string;
	}

	beforeEach(() => {
		log = [];
		harness = new Harness<Holder>(() => new Holder(), { "cydran.logging.level": "WARN" });
		harness.start();
		holder = harness.getComponent();
		child = new Node("child");
		grand = new Node("grand");
		great = new Node("great");
		holder.$c().regions().set("slot", child);
		child.$c().regions().set("inner", grand);
		grand.$c().regions().set("inner", great);
		log = [];
	});

	afterEach(() => {
		harness.stop();
		jest.useRealTimers();
	});

	describe("are unmounted when it leaves", () => {
		test("removal from a region, three levels down", () => {
			holder.$c().regions().set("slot", null);

			expect(count("child:unmount")).toBe(1);
			expect(count("grand:unmount")).toBe(1);
			expect(count("great:unmount")).toBe(1);
			expect(child.$c().isMounted()).toBe(false);
			expect(grand.$c().isMounted()).toBe(false);
			expect(great.$c().isMounted()).toBe(false);
		});

		test("removal from a series", () => {
			const member: Node = new Node("member");
			const inRegion: Node = new Node("inRegion");
			const inSeries: Node = new Node("inSeries");
			const deep: Node = new Node("deep");
			holder.$c().forSeries("list").insertLast(member);
			member.$c().regions().set("inner", inRegion);
			member.$c().forSeries("s").insertLast(inSeries);
			inRegion.$c().regions().set("inner", deep);
			log = [];

			holder.$c().forSeries("list").removeAt(0);

			// The order between siblings isn't specified, only that ancestors go first
			expect([...log].sort()).toEqual(["deep:unmount", "inRegion:unmount", "inSeries:unmount", "member:unmount"]);
			expect(log[0]).toBe("member:unmount");
			expect(log.indexOf("inRegion:unmount")).toBeLessThan(log.indexOf("deep:unmount"));
			expect([inRegion, inSeries, deep].map((component) => component.$c().isMounted())).toEqual([false, false, false]);
		});

		test("a c-each item's descendants", () => {
			harness.registerPrototype("eachItem", EachItem);
			const eachHolder: EachHolder = new EachHolder();
			holder.$c().regions().set("other", eachHolder);
			log = [];

			holder.$c().regions().set("other", null);

			expect(count("item:unmount")).toBe(2);
			expect(count("itemchild:unmount")).toBe(2);
		});

		test("the stage is cleared", () => {
			harness.getStage().setComponent(null);

			expect(count("child:unmount")).toBe(1);
			expect(count("grand:unmount")).toBe(1);
			expect(count("great:unmount")).toBe(1);
		});

		test("the stage is released", () => {
			harness.getStage().after().insertLast(new Node("after"));
			log = [];

			harness.getStage().$release();

			expect(count("child:unmount")).toBe(1);
			expect(count("grand:unmount")).toBe(1);
			expect(count("great:unmount")).toBe(1);
			expect(count("after:unmount")).toBe(1);
			expect(log.indexOf("child:unmount")).toBeLessThan(log.indexOf("grand:unmount"));
			expect(log.indexOf("grand:unmount")).toBeLessThan(log.indexOf("great:unmount"));
		});

		test("a descendant's intervals stop", () => {
			jest.useFakeTimers();
			const ticker: Ticker = new Ticker();
			great.$c().regions().set("inner", ticker);
			jest.advanceTimersByTime(250);
			expect(ticker.getTicks()).toBeGreaterThan(0);

			holder.$c().regions().set("slot", null);
			ticker.resetTicks();
			jest.advanceTimersByTime(500);
			expect(ticker.getTicks()).toBe(0);

			holder.$c().regions().set("slot", child);
			jest.advanceTimersByTime(250);
			expect(ticker.getTicks()).toBeGreaterThan(0);
		});
	});

	describe("are remounted when it is placed again", () => {
		test("placed again in a region", () => {
			holder.$c().regions().set("slot", null);
			log = [];

			holder.$c().regions().set("slot", child);

			expect(count("child:remount")).toBe(1);
			expect(count("grand:remount")).toBe(1);
			expect(count("great:remount")).toBe(1);
			expect(log.filter((entry) => entry.endsWith(":mount"))).toEqual([]);
			expect([child, grand, great].map((component) => component.$c().isMounted())).toEqual([true, true, true]);
		});

		test("a change made while away is shown", () => {
			holder.$c().regions().set("slot", null);
			great.setText("new");

			holder.$c().regions().set("slot", child);

			expect(text(great)).toBe("new");
		});

		test("repeated removal and placement", () => {
			for (let i = 0; i < 2; i++) {
				holder.$c().regions().set("slot", null);
				holder.$c().regions().set("slot", child);
			}

			for (const name of ["child", "grand", "great"]) {
				expect(count(`${name}:unmount`)).toBe(2);
				expect(count(`${name}:remount`)).toBe(2);
			}
		});
	});

	describe("order", () => {
		test("ancestors first on unmount, last on remount", () => {
			holder.$c().regions().set("slot", null);
			holder.$c().regions().set("slot", child);

			expect(log).toEqual([
				"child:unmount",
				"grand:unmount",
				"great:unmount",
				"great:remount",
				"grand:remount",
				"child:remount"
			]);
		});

		test("a component's hooks see its children mounted", () => {
			const probe: Probe = new Probe();
			holder.$c().regions().set("other", probe);
			probe.$c().regions().set("inner", new Node("probed"));

			holder.$c().regions().set("other", null);
			holder.$c().regions().set("other", probe);

			expect(probe.getSeen()).toEqual([true, true]);
		});
	});

	describe("once per departure", () => {
		test("taken out while off the page", () => {
			holder.$c().regions().set("slot", null);
			child.$c().regions().set("inner", null);

			expect(count("grand:unmount")).toBe(1);
		});

		test("moved from an off-page holder to the page", () => {
			holder.$c().regions().set("slot", null);
			log = [];

			holder.$c().regions().set("other", grand);

			expect(log).toEqual(["great:remount", "grand:remount"]);

			holder.$c().regions().set("slot", child);

			expect(log).toEqual(["great:remount", "grand:remount", "child:remount"]);
		});
	});

	test("hiding with c-if doesn't unmount", () => {
		const ifHolder: IfHolder = new IfHolder();
		const hidden: Node = new Node("hidden");
		holder.$c().regions().set("other", ifHolder);
		ifHolder.$c().regions().set("r", hidden);
		log = [];

		ifHolder.hide();
		ifHolder.$c().sync();

		expect(log).toEqual([]);
		expect(hidden.$c().isMounted()).toBe(true);
	});

	test("a child mounted before the holder left is remounted, not mounted again", () => {
		holder.$c().regions().set("slot", null);
		holder.$c().regions().set("slot", child);

		expect(count("grand:unmount")).toBe(1);
		expect(count("grand:remount")).toBe(1);
		expect(count("grand:mount")).toBe(0);
	});
});

describe("Releasing a stage whose root has hooks", () => {
	test("the root goes first", () => {
		log = [];
		const harness: Harness<Root> = new Harness<Root>(() => new Root(), { "cydran.logging.level": "WARN" });
		harness.start();
		harness.getComponent().$c().regions().set("inner", new Node("child"));
		log = [];

		harness.getStage().$release();

		expect(log).toEqual(["root:unmount", "child:unmount"]);
	});
});
