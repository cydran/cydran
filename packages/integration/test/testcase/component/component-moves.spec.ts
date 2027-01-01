/*
 * Copyright (c) 2018-2027 The Cydran Team <https://cydran.io/>
 * SPDX-License-Identifier: MIT
 *
 * This file is part of Cydran and is licensed under the MIT License.
 * See the LICENSE file in the package root for details.
 */

import { Component, Nestable } from "@cydran/cydran";
import { afterEach, beforeEach, describe, expect, test } from "@jest/globals";
import { Harness } from "@cydran/testsupport";

let log: string[] = [];

class Tracked extends Component {

	private name: string;

	constructor(name: string) {
		super(`<div data-name="${name}"><span>${name}</span><c-region name="inner"></c-region></div>`);
		this.name = name;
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

}

class Branch extends Component {

	constructor(name: string) {
		super(
			`<div data-branch="${name}"><c-region name="r"></c-region><c-region name="r2"></c-region>` +
				'<c-region name="locked" lock="true"></c-region><c-series name="s"></c-series></div>'
		);
	}

}

class Root extends Component {

	constructor() {
		super('<div><c-region name="left"></c-region><c-region name="right"></c-region></div>');
	}

}

describe("Moving a component between regions and series", () => {
	let harness: Harness<Root>;
	let left: Branch;
	let right: Branch;

	function el(component: Nestable): HTMLElement {
		return component.$c().getEl() as HTMLElement;
	}

	function isInside(component: Nestable, holder: Nestable): boolean {
		return el(holder).contains(el(component));
	}

	function seriesNames(branch: Branch): string[] {
		// The branch's regions put their components next to the series' items, so leave those out
		const inRegions: HTMLElement[] = ["r", "r2", "locked"]
			.map((name) => branch.$c().regions().get(name))
			.filter((component) => component !== null)
			.map((component) => el(component as Nestable));

		return Array.from(el(branch).children)
			.filter((child) => child.hasAttribute("data-name") && !inRegions.includes(child as HTMLElement))
			.map((child) => child.getAttribute("data-name") as string);
	}

	beforeEach(() => {
		log = [];
		harness = new Harness<Root>(() => new Root(), { "cydran.logging.level": "WARN" });
		harness.start();
		left = new Branch("left");
		right = new Branch("right");
		harness.getComponent().$c().regions().set("left", left);
		harness.getComponent().$c().regions().set("right", right);
	});

	afterEach(() => {
		harness.stop();
	});

	describe("out of a region", () => {
		let x: Tracked;

		beforeEach(() => {
			x = new Tracked("x");
			left.$c().regions().set("r", x);
			log = [];
		});

		test("into a region of another branch empties the old region", () => {
			right.$c().regions().set("r", x);

			expect(right.$c().regions().get("r")).toBe(x);
			expect(left.$c().regions().get("r")).toBeNull();
			expect(isInside(x, right)).toBe(true);
			expect(isInside(x, left)).toBe(false);
		});

		test("runs onUnmount and onRemount once each", () => {
			right.$c().regions().set("r", x);

			expect(log).toEqual(["x:unmount", "x:remount"]);
			expect(x.$c().isMounted()).toBe(true);
		});

		test("the old region takes another component afterwards without touching the moved one", () => {
			right.$c().regions().set("r", x);
			log = [];
			const y: Tracked = new Tracked("y");
			left.$c().regions().set("r", y);

			expect(left.$c().regions().get("r")).toBe(y);
			expect(isInside(y, left)).toBe(true);
			expect(isInside(y, right)).toBe(false);
			expect(right.$c().regions().get("r")).toBe(x);
			expect(isInside(x, right)).toBe(true);
			expect(log).toEqual(["y:mount"]);
		});

		test("clearing the old region afterwards changes nothing", () => {
			right.$c().regions().set("r", x);
			log = [];
			left.$c().regions().set("r", null);

			expect(right.$c().regions().get("r")).toBe(x);
			expect(isInside(x, right)).toBe(true);
			expect(x.$c().isMounted()).toBe(true);
			expect(log).toEqual([]);
		});

		test("into a series of another branch", () => {
			right.$c().forSeries("s").insertLast(x);

			expect(right.$c().forSeries("s").contains(x)).toBe(true);
			expect(left.$c().regions().get("r")).toBeNull();
			expect(seriesNames(right)).toEqual(["x"]);
			expect(isInside(x, left)).toBe(false);
			expect(log).toEqual(["x:unmount", "x:remount"]);
		});

		test("into another region of the same component runs the hooks and empties the old region", () => {
			left.$c().regions().set("r2", x);

			expect(left.$c().regions().get("r2")).toBe(x);
			expect(left.$c().regions().get("r")).toBeNull();
			expect(log).toEqual(["x:unmount", "x:remount"]);
		});

		test("into a series of the same component runs the hooks and empties the region", () => {
			left.$c().forSeries("s").insertFirst(x);

			expect(left.$c().forSeries("s").contains(x)).toBe(true);
			expect(left.$c().regions().get("r")).toBeNull();
			expect(seriesNames(left)).toEqual(["x"]);
			expect(log).toEqual(["x:unmount", "x:remount"]);
		});

		test("takes the moved component's children along", () => {
			const child: Tracked = new Tracked("child");
			x.$c().regions().set("inner", child);
			right.$c().regions().set("r", x);

			expect(x.$c().regions().get("inner")).toBe(child);
			expect(isInside(child, x)).toBe(true);
			expect(isInside(child, right)).toBe(true);
			expect(child.$c().isMounted()).toBe(true);
		});

		test("through the stage's setComponent", () => {
			harness.getStage().setComponent(x);

			expect(left.$c().regions().get("r")).toBeNull();
			expect(isInside(x, left)).toBe(false);
			expect(harness.getDocument().querySelector('[data-name="x"]')).toBe(el(x));
		});

		test("setting a region to the component it already holds changes nothing", () => {
			left.$c().regions().set("r", x);

			expect(left.$c().regions().get("r")).toBe(x);
			expect(log).toEqual([]);
		});
	});

	describe("out of a series", () => {
		let a: Tracked;
		let x: Tracked;
		let b: Tracked;

		beforeEach(() => {
			a = new Tracked("a");
			x = new Tracked("x");
			b = new Tracked("b");
			left.$c().forSeries("s").insertLast(a);
			left.$c().forSeries("s").insertLast(x);
			left.$c().forSeries("s").insertLast(b);
			log = [];
		});

		test("into a region leaves the series shorter, in order", () => {
			right.$c().regions().set("r", x);

			expect(right.$c().regions().get("r")).toBe(x);
			expect(left.$c().forSeries("s").contains(x)).toBe(false);
			expect(left.$c().forSeries("s").getAt(0)).toBe(a);
			expect(left.$c().forSeries("s").getAt(1)).toBe(b);
			expect(seriesNames(left)).toEqual(["a", "b"]);
			expect(isInside(x, right)).toBe(true);
			expect(log).toEqual(["x:unmount", "x:remount"]);
		});

		test("into another series; later changes to the old series leave it alone", () => {
			right.$c().forSeries("s").insertLast(x);
			left.$c().forSeries("s").removeAt(1);
			left.$c().forSeries("s").insertLast(new Tracked("c"));

			expect(right.$c().forSeries("s").contains(x)).toBe(true);
			expect(seriesNames(right)).toEqual(["x"]);
			expect(seriesNames(left)).toEqual(["a", "c"]);
			expect(x.$c().isMounted()).toBe(true);
		});

		test("back into the region it left", () => {
			const y: Tracked = new Tracked("y");
			right.$c().regions().set("r", y);
			right.$c().regions().set("r", x);
			right.$c().forSeries("s").insertLast(x);
			right.$c().regions().set("r", x);

			expect(right.$c().regions().get("r")).toBe(x);
			expect(right.$c().forSeries("s").contains(x)).toBe(false);
			expect(seriesNames(right)).toEqual([]);
		});

		test("replaceAt with a component held by a region", () => {
			const y: Tracked = new Tracked("y");
			right.$c().regions().set("r", y);
			log = [];
			left.$c().forSeries("s").replaceAt(0, y);

			expect(left.$c().forSeries("s").getAt(0)).toBe(y);
			expect(right.$c().regions().get("r")).toBeNull();
			expect(seriesNames(left)).toEqual(["y", "x", "b"]);
			expect(log).toEqual(["y:unmount", "a:unmount", "y:remount"]);
		});
	});

	describe("out of a locked region", () => {
		let x: Tracked;

		beforeEach(() => {
			x = new Tracked("x");
			left.$c().regions().set("locked", x);
			log = [];
		});

		test("into a region throws LockedRegionError and changes nothing", () => {
			const z: Tracked = new Tracked("z");
			right.$c().regions().set("r", z);
			log = [];

			expect(() => right.$c().regions().set("r", x)).toThrow(expect.objectContaining({ name: "LockedRegionError" }));
			expect(left.$c().regions().get("locked")).toBe(x);
			expect(isInside(x, left)).toBe(true);
			expect(right.$c().regions().get("r")).toBe(z);
			expect(isInside(z, right)).toBe(true);
			expect(log).toEqual([]);
		});

		test("into a series throws LockedRegionError and changes nothing", () => {
			expect(() => right.$c().forSeries("s").insertLast(x)).toThrow(expect.objectContaining({ name: "LockedRegionError" }));
			expect(right.$c().forSeries("s").contains(x)).toBe(false);
			expect(left.$c().regions().get("locked")).toBe(x);
			expect(isInside(x, left)).toBe(true);
		});
	});

	describe("a move the target refuses", () => {
		let x: Tracked;

		beforeEach(() => {
			x = new Tracked("x");
			left.$c().regions().set("r", x);
			log = [];
		});

		test("a locked target region that holds a component", () => {
			const z: Tracked = new Tracked("z");
			right.$c().regions().set("locked", z);

			expect(() => right.$c().regions().set("locked", x)).toThrow(expect.objectContaining({ name: "LockedRegionError" }));
			expect(left.$c().regions().get("r")).toBe(x);
			expect(isInside(x, left)).toBe(true);
			expect(right.$c().regions().get("locked")).toBe(z);
		});

		test("an index out of bounds", () => {
			right.$c().forSeries("s").insertLast(new Tracked("a"));
			right.$c().forSeries("s").insertLast(new Tracked("b"));

			expect(() => right.$c().forSeries("s").insertBefore(5, x)).toThrow(expect.objectContaining({ name: "BoundsError" }));
			expect(left.$c().regions().get("r")).toBe(x);
			expect(isInside(x, left)).toBe(true);
		});
	});
});
