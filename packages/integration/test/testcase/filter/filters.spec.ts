/*
 * Copyright (c) 2018-2026 The Cydran Team <https://cydran.io/>
 * SPDX-License-Identifier: MIT
 *
 * This file is part of Cydran and is licensed under the MIT License.
 * See the LICENSE file in the package root for details.
 */

import { Component, Filter, LimitOffsetFilter, PagedFilter } from "@cydran/cydran";
import { Harness } from "@cydran/testsupport";
import { describe, expect, test } from "@jest/globals";

interface Item {

	n: number;

	active: boolean;

}

function item(n: number, active: boolean = true): Item {
	return { n: n, active: active };
}

function ns(filter: Filter): number[] {
	return (filter.items() as Item[]).map((i: Item) => i.n);
}

/** A component holding a list and the parameters the filters read. */
class Items extends Component {

	public items: Item[] = [3, 1, 4, 2].map((n: number) => item(n));

	public min: number = 0;

	public max: number = 100;

	public direction: number = 1;

	constructor() {
		super("<div><p>x</p></div>");
	}

}

/** A component that builds its filter in its constructor. */
class BuiltInConstructor extends Component {

	public items: Item[] = [1, 2, 3, 4].map((n: number) => item(n));

	public min: number = 2;

	public plain: Filter;

	public filter: Filter;

	public paged: PagedFilter;

	public evaluated: unknown;

	constructor() {
		super("<div><p>x</p></div>");
		this.plain = this.$c().createFilter("m().items").build();
		this.filter = this.$c().createFilter("m().items").withPredicate("v().n > p(0)", "m().min").build();
		this.paged = this.$c().createFilter("m().items").paged();
		this.paged.setPageSize(3);
		this.evaluated = this.$c().evaluate("m().min");
	}

}

/** A component rendering a paged filter with c-each. */
class Rendering extends Component {

	public items: Item[] = [5, 3, 8, 1, 9, 2, 7].map((n: number) => item(n));

	public min: number = 0;

	public paged: PagedFilter;

	constructor() {
		super(
			'<div><ul c-each="m().paged.items()" c-each-mode="none"><template c-type="item"><li>{{ v().n }}</li></template></ul></div>'
		);
		this.items.forEach((i: Item, index: number) => ((i as unknown as { id: number }).id = index));
		this.paged = this.$c().createFilter("m().items").withPredicate("v().n > p(0)", "m().min").withSort("a.n - b.n").paged();
		this.paged.setPageSize(3);
	}

}

function start(): Items {
	return new Harness<Items>(() => new Items()).start().getComponent();
}

describe("Filters / phases", () => {
	test("a filter with no phases has the list's items in order", () => {
		const c: Items = start();
		const filter: Filter = c.$c().createFilter("m().items").build();

		expect(ns(filter)).toEqual([3, 1, 4, 2]);
		expect(filter.items()[0]).toBe(c.items[0]);
	});

	test("a predicate keeps the items for which it is truthy, in order", () => {
		const c: Items = start();
		const filter: Filter = c.$c().createFilter("m().items").withPredicate("v().n > 1").build();

		expect(ns(filter)).toEqual([3, 4, 2]);
	});

	test("a predicate gets the index", () => {
		const c: Items = start();
		const filter: Filter = c.$c().createFilter("m().items").withPredicate("$index % 2 === 0").build();

		expect(ns(filter)).toEqual([3, 4]);
	});

	test("a simple predicate keeps the items for which it is true", () => {
		const c: Items = start();
		const filter: Filter = c
			.$c()
			.createFilter("m().items")
			.withSimplePredicate((index: number, value: unknown) => (value as Item).n % 2 === 0)
			.build();

		expect(ns(filter)).toEqual([4, 2]);
	});

	test("predicate then sort, and the source is not modified", () => {
		const c: Items = start();
		const source: Item[] = c.items;
		const filter: Filter = c.$c().createFilter("m().items").withPredicate("v().n > 1").withSort("b.n - a.n").build();

		expect(ns(filter)).toEqual([4, 3, 2]);
		expect(c.items).toBe(source);
		expect(c.items.map((i: Item) => i.n)).toEqual([3, 1, 4, 2]);
	});

	test("a withPhase function replaces the items with its result", () => {
		const c: Items = start();
		const filter: Filter = c
			.$c()
			.createFilter("m().items")
			.withPhase((input: unknown[]) => input.slice().reverse())
			.build();

		expect(ns(filter)).toEqual([2, 4, 1, 3]);
		expect(c.items.map((i: Item) => i.n)).toEqual([3, 1, 4, 2]);
	});

	test("withLimit keeps the first items", () => {
		const c: Items = start();
		const filter: Filter = c.$c().createFilter("m().items").withSort("a.n - b.n").withLimit(2).build();

		expect(ns(filter)).toEqual([1, 2]);
	});

	test("with applies a function to the builder", () => {
		const c: Items = start();
		const filter: Filter = c
			.$c()
			.createFilter("m().items")
			.with((builder) => builder.withPredicate("v().n > 2"))
			.build();

		expect(ns(filter)).toEqual([3, 4]);
	});

	test("an extended filter passes the first filter's items through its own phases", () => {
		const c: Items = start();
		const first: Filter = c.$c().createFilter("m().items").withPredicate("v().n > 1").build();
		const extended: Filter = first.extend().withPredicate("v().n < 4").build();

		expect(ns(first)).toEqual([3, 4, 2]);
		expect(ns(extended)).toEqual([3, 2]);
	});
});

describe("Filters / list changes", () => {
	test("an item pushed onto the list appears where the phases put it", () => {
		const c: Items = start();
		const filter: Filter = c.$c().createFilter("m().items").withPredicate("v().n > 1").withSort("a.n - b.n").build();
		c.items.push(item(0), item(5), item(3));
		c.$c().sync();

		expect(ns(filter)).toEqual([2, 3, 3, 4, 5]);
	});

	test("an item spliced out of the list disappears", () => {
		const c: Items = start();
		const filter: Filter = c.$c().createFilter("m().items").withPredicate("v().n > 1").build();
		c.items.splice(0, 1);
		c.$c().sync();

		expect(ns(filter)).toEqual([4, 2]);
	});

	test("a reordered list gives reordered items", () => {
		const c: Items = start();
		const filter: Filter = c.$c().createFilter("m().items").withPredicate("v().n > 1").build();
		c.items.reverse();
		c.$c().sync();

		expect(ns(filter)).toEqual([2, 4, 3]);
	});

	test("a replaced list gives the new list's items", () => {
		const c: Items = start();
		const filter: Filter = c.$c().createFilter("m().items").withPredicate("v().n > 1").build();
		c.items = [item(7), item(0), item(8)];
		c.$c().sync();

		expect(ns(filter)).toEqual([7, 8]);
		expect(filter.items()[0]).toBe(c.items[0]);
	});

	test("an item whose field changes so that it fails a predicate leaves the items", () => {
		const c: Items = start();
		const filter: Filter = c.$c().createFilter("m().items").withPredicate("v().active").build();
		c.items[1].active = false;
		c.$c().sync();

		expect(ns(filter)).toEqual([3, 4, 2]);
	});

	test("an item whose sort field changes moves", () => {
		const c: Items = start();
		const filter: Filter = c.$c().createFilter("m().items").withSort("a.n - b.n").build();
		c.items[0].n = 10;
		c.$c().sync();

		expect(ns(filter)).toEqual([1, 2, 4, 10]);
	});

	test("after the list is replaced with copies and one is edited, the items are the new objects", () => {
		const c: Items = start();
		c.max = 4;
		c.$c().sync();
		const filter: Filter = c
			.$c()
			.createFilter("m().items")
			.withPredicate("v().n < p(0)", "m().max")
			.withPredicate("v().n > 1")
			.build();
		c.items = c.items.map((i: Item) => ({ ...i }));
		c.items[2].n = 5;
		c.$c().sync();

		expect(ns(filter)).toEqual([3, 2]);
		expect(filter.items()[0]).toBe(c.items[0]);
		expect(filter.items()[1]).toBe(c.items[3]);
	});

	test("an extended filter follows a field that only its own predicate reads", () => {
		const c: Items = start();
		const parent: Filter = c.$c().createFilter("m().items").withPredicate("v().active").build();
		const extended: Filter = parent.extend().withPredicate("v().n > 5").build();

		expect(ns(extended)).toEqual([]);

		c.items[0].n = 8;
		c.$c().sync();

		expect(ns(parent)).toEqual([8, 1, 4, 2]);
		expect(ns(extended)).toEqual([8]);
	});

	test("a filter with no changes keeps its items after a sync", () => {
		const c: Items = start();
		const filter: Filter = c.$c().createFilter("m().items").withPredicate("v().n > 1").build();
		c.$c().sync();

		expect(ns(filter)).toEqual([3, 4, 2]);
	});
});

describe("Filters / parameter changes", () => {
	test("the parameter of a single predicate", () => {
		const c: Items = start();
		const filter: Filter = c.$c().createFilter("m().items").withPredicate("v().n > p(0)", "m().min").build();
		c.min = 2;
		c.$c().sync();

		expect(ns(filter)).toEqual([3, 4]);
	});

	test("the parameter of the first of two predicates", () => {
		const c: Items = start();
		const filter: Filter = c
			.$c()
			.createFilter("m().items")
			.withPredicate("v().n > p(0)", "m().min")
			.withPredicate("v().n < p(0)", "m().max")
			.build();
		c.min = 2;
		c.$c().sync();

		expect(ns(filter)).toEqual([3, 4]);
	});

	test("the parameter of the second of two predicates", () => {
		const c: Items = start();
		const filter: Filter = c
			.$c()
			.createFilter("m().items")
			.withPredicate("v().n < p(0)", "m().max")
			.withPredicate("v().n > p(0)", "m().min")
			.build();
		c.min = 2;
		c.$c().sync();

		expect(ns(filter)).toEqual([3, 4]);
	});

	test("the parameter of a sort", () => {
		const c: Items = start();
		const filter: Filter = c.$c().createFilter("m().items").withSort("(a.n - b.n) * p(0)", "m().direction").build();
		c.direction = -1;
		c.$c().sync();

		expect(ns(filter)).toEqual([4, 3, 2, 1]);
	});

	test("the parameter of a predicate after a parameterized sort", () => {
		const c: Items = start();
		const filter: Filter = c
			.$c()
			.createFilter("m().items")
			.withSort("(a.n - b.n) * p(0)", "m().direction")
			.withPredicate("v().n > p(0)", "m().min")
			.build();
		c.min = 1;
		c.$c().sync();

		expect(ns(filter)).toEqual([2, 3, 4]);
	});

	test("the parameter of a sort before a predicate", () => {
		const c: Items = start();
		const filter: Filter = c
			.$c()
			.createFilter("m().items")
			.withSort("(a.n - b.n) * p(0)", "m().direction")
			.withPredicate("v().n > p(0)", "m().min")
			.build();
		c.direction = -1;
		c.$c().sync();

		expect(ns(filter)).toEqual([4, 3, 2, 1]);
	});

	test("the parameter of a predicate in an extended filter", () => {
		const c: Items = start();
		const parent: Filter = c.$c().createFilter("m().items").withPredicate("v().n < p(0)", "m().max").build();
		const extended: Filter = parent.extend().withPredicate("v().n > p(0)", "m().min").build();
		c.min = 2;
		c.$c().sync();

		expect(ns(extended)).toEqual([3, 4]);
	});

	test("a parameter and the list changing in one sync", () => {
		const c: Items = start();
		const filter: Filter = c
			.$c()
			.createFilter("m().items")
			.withPredicate("v().n < p(0)", "m().max")
			.withPredicate("v().n > p(0)", "m().min")
			.build();
		c.items.push(item(6));
		c.min = 3;
		c.$c().sync();

		expect(ns(filter)).toEqual([4, 6]);
	});
});

describe("Filters / limited", () => {
	function limited(c: Items): LimitOffsetFilter {
		return c.$c().createFilter("m().items").withSort("a.n - b.n").limited();
	}

	test("has every item by default", () => {
		const filter: LimitOffsetFilter = limited(start());

		expect(ns(filter)).toEqual([1, 2, 3, 4]);
		expect(filter.getLimit()).toBeNull();
		expect(filter.getOffset()).toBe(0);
	});

	test("a limit keeps the first items", () => {
		const filter: LimitOffsetFilter = limited(start());
		filter.setLimit(2);

		expect(ns(filter)).toEqual([1, 2]);
	});

	test("an offset skips items", () => {
		const filter: LimitOffsetFilter = limited(start());
		filter.setOffset(1);

		expect(ns(filter)).toEqual([2, 3, 4]);
	});

	test("a limit and an offset together", () => {
		const filter: LimitOffsetFilter = limited(start());
		filter.setLimitAndOffset(2, 1);

		expect(ns(filter)).toEqual([2, 3]);
		expect(filter.getLimit()).toBe(2);
		expect(filter.getOffset()).toBe(1);
	});

	test("resetting the limit and offset gives every item again", () => {
		const filter: LimitOffsetFilter = limited(start());
		filter.setLimitAndOffset(2, 1);
		filter.setLimit(null as unknown as number);
		filter.setOffset(null as unknown as number);

		expect(ns(filter)).toEqual([1, 2, 3, 4]);
	});

	test("follows the parent's list", () => {
		const c: Items = start();
		const filter: LimitOffsetFilter = limited(c);
		filter.setLimitAndOffset(2, 1);
		c.items.push(item(0));
		c.$c().sync();

		expect(ns(filter)).toEqual([1, 2]);
	});

	test("follows a parameter of the parent's last phase", () => {
		const c: Items = start();
		const filter: LimitOffsetFilter = c
			.$c()
			.createFilter("m().items")
			.withSort("a.n - b.n")
			.withPredicate("v().n > p(0)", "m().min")
			.limited();
		filter.setLimit(2);
		c.min = 1;
		c.$c().sync();

		expect(ns(filter)).toEqual([2, 3]);
	});
});

describe("Filters / paged", () => {
	function paged(c: Items, size: number): PagedFilter {
		c.items = [1, 2, 3, 4, 5, 6, 7].map((n: number) => item(n));
		c.$c().sync();
		const filter: PagedFilter = c.$c().createFilter("m().items").paged();
		filter.setPageSize(size);

		return filter;
	}

	test("starts on the first page of ten", () => {
		const c: Items = start();
		const filter: PagedFilter = c.$c().createFilter("m().items").paged();

		expect(filter.getPage()).toBe(0);
		expect(filter.getPageSize()).toBe(10);
		expect(filter.getTotalPages()).toBe(1);
		expect(ns(filter)).toEqual([3, 1, 4, 2]);
	});

	test("pages through the items", () => {
		const filter: PagedFilter = paged(start(), 3);

		expect(ns(filter)).toEqual([1, 2, 3]);
		expect(filter.getTotalPages()).toBe(3);
		expect(filter.isAtBeginning()).toBe(true);
		expect(filter.isMoreBefore()).toBe(false);
		expect(filter.isMoreAfter()).toBe(true);

		filter.toNext();
		expect(filter.getPage()).toBe(1);
		expect(ns(filter)).toEqual([4, 5, 6]);
		expect(filter.isMoreBefore()).toBe(true);
		expect(filter.isMoreAfter()).toBe(true);

		filter.toNext();
		expect(ns(filter)).toEqual([7]);
		expect(filter.isAtEnd()).toBe(true);
		expect(filter.isMoreAfter()).toBe(false);

		filter.toPrevious();
		expect(ns(filter)).toEqual([4, 5, 6]);
	});

	test("toStart and toEnd", () => {
		const filter: PagedFilter = paged(start(), 3);
		filter.toEnd();

		expect(filter.getPage()).toBe(2);
		expect(ns(filter)).toEqual([7]);

		filter.toStart();
		expect(filter.getPage()).toBe(0);
		expect(ns(filter)).toEqual([1, 2, 3]);
	});

	test("keeps the page within bounds", () => {
		const filter: PagedFilter = paged(start(), 3);
		filter.setPage(9);
		expect(filter.getPage()).toBe(2);

		filter.setPage(-4);
		expect(filter.getPage()).toBe(0);

		filter.toPrevious();
		expect(filter.getPage()).toBe(0);
	});

	test("a smaller page size changes the window", () => {
		const filter: PagedFilter = paged(start(), 3);
		filter.setPageSize(2);
		filter.toNext();

		expect(ns(filter)).toEqual([3, 4]);
		expect(filter.getTotalPages()).toBe(4);
	});

	test("the page is clamped when the list shrinks", () => {
		const c: Items = start();
		const filter: PagedFilter = paged(c, 3);
		filter.setPage(2);
		c.items.splice(4, 3);
		c.$c().sync();

		expect(filter.getPage()).toBe(1);
		expect(ns(filter)).toEqual([4]);
		expect(filter.getTotalPages()).toBe(2);
	});

	test("the page is clamped when the page size grows", () => {
		const filter: PagedFilter = paged(start(), 3);
		filter.setPage(2);
		filter.setPageSize(5);

		expect(filter.getPage()).toBe(1);
		expect(ns(filter)).toEqual([6, 7]);
		expect(filter.isAtEnd()).toBe(true);
	});

	test("follows items added to the list", () => {
		const c: Items = start();
		const filter: PagedFilter = paged(c, 3);
		filter.toEnd();
		c.items.push(item(8));
		c.$c().sync();

		expect(ns(filter)).toEqual([7, 8]);
	});

	test("follows a parameter of the parent's second predicate", () => {
		const c: Items = start();
		c.items = [1, 2, 3, 4, 5, 6, 7].map((n: number) => item(n));
		c.$c().sync();
		const filter: PagedFilter = c
			.$c()
			.createFilter("m().items")
			.withPredicate("v().n < p(0)", "m().max")
			.withPredicate("v().n > p(0)", "m().min")
			.paged();
		filter.setPageSize(3);
		c.min = 4;
		c.$c().sync();

		expect(ns(filter)).toEqual([5, 6, 7]);
		expect(filter.getTotalPages()).toBe(1);
	});
});

describe("Filters / built in the constructor", () => {
	test("have their items once the component is mounted", () => {
		const c: BuiltInConstructor = new Harness<BuiltInConstructor>(() => new BuiltInConstructor()).start().getComponent();

		expect(ns(c.plain)).toEqual([1, 2, 3, 4]);
		expect(ns(c.filter)).toEqual([3, 4]);
		expect(ns(c.paged)).toEqual([1, 2, 3]);
		expect(c.paged.getTotalPages()).toBe(2);
	});

	test("follow changes after mount", () => {
		const c: BuiltInConstructor = new Harness<BuiltInConstructor>(() => new BuiltInConstructor()).start().getComponent();
		c.min = 3;
		c.items.push(item(5));
		c.$c().sync();

		expect(ns(c.filter)).toEqual([4, 5]);
		expect(ns(c.plain)).toEqual([1, 2, 3, 4, 5]);
	});

	test("$c().evaluate reads the component in the constructor", () => {
		const c: BuiltInConstructor = new Harness<BuiltInConstructor>(() => new BuiltInConstructor()).start().getComponent();

		expect(c.evaluated).toBe(2);
	});
});

describe("Filters / rendered with c-each", () => {
	function texts(harness: Harness<Rendering>): string[] {
		return Array.from(harness.getDocument().querySelectorAll("li")).map((li: Element) => (li.textContent ?? "").trim());
	}

	test("the page is rendered and follows changes", () => {
		const harness: Harness<Rendering> = new Harness<Rendering>(() => new Rendering()).start();
		const c: Rendering = harness.getComponent();

		expect(texts(harness)).toEqual(["1", "2", "3"]);

		c.min = 2;
		c.$c().sync();
		expect(texts(harness)).toEqual(["3", "5", "7"]);

		c.paged.toNext();
		c.$c().sync();
		expect(texts(harness)).toEqual(["8", "9"]);

		c.items[0].n = 10;
		c.$c().sync();
		expect(texts(harness)).toEqual(["9", "10"]);
	});
});
