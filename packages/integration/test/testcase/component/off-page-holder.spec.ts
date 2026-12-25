/*
 * Copyright (c) 2018-2026 The Cydran Team <https://cydran.io/>
 * SPDX-License-Identifier: MIT
 *
 * This file is part of Cydran and is licensed under the MIT License.
 * See the LICENSE file in the package root for details.
 */

import { Component } from "@cydran/cydran";
import { afterEach, beforeEach, describe, expect, test } from "@jest/globals";
import { Harness } from "@cydran/testsupport";

class Leaf extends Component {

	private name: string;

	private mounts: number;

	private remounts: number;

	constructor(name: string) {
		super('<p data-testid="leaf">{{m().name}}</p>');
		this.name = name;
		this.mounts = 0;
		this.remounts = 0;
	}

	public onMount(): void {
		this.mounts++;
	}

	public onRemount(): void {
		this.remounts++;
	}

	public getMounts(): number {
		return this.mounts;
	}

	public getRemounts(): number {
		return this.remounts;
	}

}

class ValueLeaf extends Component {

	constructor() {
		super('<p data-testid="value">{{v()}}</p>');
	}

}

class Holder extends Component {

	private label: string;

	constructor() {
		super(
			'<div><c-region name="r"></c-region><c-region name="v" value="m().label"></c-region><c-series name="s"></c-series></div>'
		);
		this.label = "holder value";
	}

	public setLabel(label: string): void {
		this.label = label;
	}

}

class Root extends Component {

	constructor() {
		super('<div><c-region name="slot"></c-region></div>');
	}

}

describe("Children placed in a component that is off the page", () => {
	let harness: Harness<Root>;
	let root: Root;
	let holder: Holder;

	function leafTexts(): string[] {
		return Array.from(harness.getDocument().querySelectorAll('[data-testid="leaf"]')).map((el) => el.textContent as string);
	}

	function removeHolder(): void {
		root.$c().regions().set("slot", holder);
		root.$c().regions().set("slot", null);
	}

	function placeHolderAgain(): void {
		root.$c().regions().set("slot", holder);
	}

	beforeEach(() => {
		harness = new Harness<Root>(() => new Root(), { "cydran.logging.level": "WARN" });
		harness.start();
		root = harness.getComponent();
		holder = new Holder();
	});

	afterEach(() => {
		harness.stop();
	});

	test("a region of a removed component takes a child without an error", () => {
		removeHolder();
		const leaf: Leaf = new Leaf("added while away");

		expect(() => holder.$c().regions().set("r", leaf)).not.toThrow();
		expect(holder.$c().regions().get("r")).toBe(leaf);
		expect(leaf.getMounts()).toEqual(0);
	});

	test("the child takes the holder's context", () => {
		removeHolder();
		const leaf: Leaf = new Leaf("added while away");
		holder.$c().regions().set("r", leaf);

		expect(leaf.$c().getContext()).toBe(holder.$c().getContext());
	});

	test("the child is mounted and shown once the holder is placed again", () => {
		removeHolder();
		const leaf: Leaf = new Leaf("added while away");
		holder.$c().regions().set("r", leaf);
		placeHolderAgain();

		expect(leaf.getMounts()).toEqual(1);
		expect(leaf.getRemounts()).toEqual(0);
		expect(leafTexts()).toEqual(["added while away"]);
	});

	test("a series of a removed component takes a child, mounted once the holder is placed again", () => {
		removeHolder();
		const leaf: Leaf = new Leaf("inserted while away");

		expect(() => holder.$c().forSeries("s").insertLast(leaf)).not.toThrow();
		expect(leaf.$c().getContext()).toBe(holder.$c().getContext());
		expect(leaf.getMounts()).toEqual(0);

		placeHolderAgain();

		expect(leaf.getMounts()).toEqual(1);
		expect(leafTexts()).toEqual(["inserted while away"]);
	});

	test("a region child can be replaced while the holder is away", () => {
		const first: Leaf = new Leaf("first");
		root.$c().regions().set("slot", holder);
		holder.$c().regions().set("r", first);
		root.$c().regions().set("slot", null);
		const second: Leaf = new Leaf("second");

		expect(() => holder.$c().regions().set("r", second)).not.toThrow();
		expect(holder.$c().regions().get("r")).toBe(second);

		placeHolderAgain();

		expect(second.getMounts()).toEqual(1);
		expect(leafTexts()).toEqual(["second"]);
	});

	test("a child set and cleared while the holder is away is never mounted", () => {
		removeHolder();
		const leaf: Leaf = new Leaf("gone again");
		holder.$c().regions().set("r", leaf);
		holder.$c().regions().set("r", null);
		placeHolderAgain();

		expect(leaf.getMounts()).toEqual(0);
		expect(leafTexts()).toEqual([]);
	});

	test("a child mounted before the holder left is not mounted again", () => {
		const leaf: Leaf = new Leaf("placed first");
		root.$c().regions().set("slot", holder);
		holder.$c().regions().set("r", leaf);
		root.$c().regions().set("slot", null);
		placeHolderAgain();

		expect(leaf.getMounts()).toEqual(1);
		expect(leafTexts()).toEqual(["placed first"]);
	});

	test("a child added while away shows the holder's current value", () => {
		removeHolder();
		holder.setLabel("set while away");
		holder.$c().regions().set("v", new ValueLeaf());
		placeHolderAgain();

		expect(harness.getDocument().querySelector('[data-testid="value"]')?.textContent).toEqual("set while away");
	});
});
