/*
 * Copyright (c) 2018-2026 The Cydran Team <https://cydran.io/>
 * SPDX-License-Identifier: MIT
 *
 * This file is part of Cydran and is licensed under the MIT License.
 * See the LICENSE file in the package root for details.
 */

import { Component, Filter } from "@cydran/cydran";
import { Harness } from "@cydran/testsupport";
import { describe, expect, test } from "@jest/globals";

/** A component that counts and records the values its watch on m().count receives. */
class Watching extends Component {

	public count: number = 0;

	public seen: number[] = [];

	public watchOnMount: boolean = false;

	public watchOnRemount: boolean = false;

	constructor() {
		super("<div><p>x</p></div>");
	}

	public onMount(): void {
		if (this.watchOnMount) {
			this.watchCount();
		}
	}

	public onRemount(): void {
		if (this.watchOnRemount) {
			this.watchCount();
		}
	}

	public watchCount(): void {
		this.$c().onExpressionValueChange("m().count").invoke("onCount");
	}

	public onCount(previous: number, current: number): void {
		this.seen.push(current);
	}

}

class Parent extends Component {

	constructor() {
		super('<div><c-region name="slot"></c-region></div>');
	}

}

class Filtering extends Component {

	public items: string[] = ["a", "b"];

	public filter: Filter = null;

	constructor() {
		super("<div><p>x</p></div>");
	}

	public onMount(): void {
		this.filter = this.$c().createFilter("m().items").build();
	}

}

function startParent(): Harness<Parent> {
	return new Harness<Parent>(() => new Parent()).start();
}

describe("Digestion / mediators created after mount", () => {
	test("a watch registered in onMount is called for the next change", () => {
		const parent: Parent = startParent().getComponent();
		const child: Watching = new Watching();
		child.watchOnMount = true;
		parent.$c().regions().set("slot", child);

		child.count = 5;
		child.$c().sync();

		expect(child.seen).toEqual([5]);
	});

	test("a watch registered in onRemount is called for the next change", () => {
		const parent: Parent = startParent().getComponent();
		const child: Watching = new Watching();
		child.watchOnRemount = true;
		parent.$c().regions().set("slot", child);
		parent.$c().regions().set("slot", null);
		parent.$c().regions().set("slot", child);

		child.count = 5;
		child.$c().sync();

		expect(child.seen).toEqual([5]);
	});

	test("registering a watch in onMount does not call it", () => {
		const parent: Parent = startParent().getComponent();
		const child: Watching = new Watching();
		child.watchOnMount = true;
		parent.$c().regions().set("slot", child);

		child.$c().sync();

		expect(child.seen).toEqual([]);
	});

	test("a filter created in onMount follows its list", () => {
		const parent: Parent = startParent().getComponent();
		const child: Filtering = new Filtering();
		parent.$c().regions().set("slot", child);

		child.items.push("c");
		child.$c().sync();

		expect(child.filter.items()).toEqual(["a", "b", "c"]);
	});

	test("a watch registered while unmounted is called only for changes after the next mount", () => {
		const parent: Parent = startParent().getComponent();
		const child: Watching = new Watching();
		parent.$c().regions().set("slot", child);
		parent.$c().regions().set("slot", null);

		child.watchCount();
		child.count = 1;
		child.$c().sync();

		expect(child.seen).toEqual([]);

		parent.$c().regions().set("slot", child);
		child.count = 2;
		child.$c().sync();

		expect(child.seen).toEqual([2]);
	});
});
