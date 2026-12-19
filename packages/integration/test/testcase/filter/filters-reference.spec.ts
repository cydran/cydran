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

/*
 * Applies seeded random operations to a component with several filters, syncs after each one, and compares every
 * filter's items, by identity, with the same computation done on plain arrays.
 */

interface Item {

	id: number;

	n: number;

	active: boolean;

}

type Operation =

		| "push"
		| "splice"
		| "move"
		| "replace"
		| "copy"
		| "edit"
		| "toggle"
		| "p1"
		| "p2a"
		| "p2b"
		| "dir"
		| "p3"
		| "p6"
		| "limit"
		| "page"
		| "size";

const OPERATIONS: Operation[] = [
	"push",
	"splice",
	"move",
	"replace",
	"copy",
	"edit",
	"toggle",
	"p1",
	"p2a",
	"p2b",
	"dir",
	"p3",
	"p6",
	"limit",
	"page",
	"size"
];

/** Operations to leave out of the run (none: every operation is applied). */
const EXCLUDED: Operation[] = [];

const STEPS: number = 400;

const SEEDS: number[] = [1, 560, 20261207];

function random(seed: number): () => number {
	let state: number = seed >>> 0;

	return () => {
		state = (state + 0x6d2b79f5) >>> 0;
		let t: number = state;
		t = Math.imul(t ^ (t >>> 15), t | 1);
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);

		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

class Subject extends Component {

	public items: Item[] = [];

	public p1: number = 50;

	public p2a: number = 80;

	public p2b: number = 20;

	public dir: number = 1;

	public p3: number = 30;

	public p6: number = 10;

	public predicate: Filter;

	public twoPredicates: Filter;

	public sortThenPredicate: Filter;

	public activeOnly: Filter;

	public extended: Filter;

	public limited: LimitOffsetFilter;

	public paged: PagedFilter;

	constructor() {
		super("<div><p>x</p></div>");
	}

	public build(): void {
		this.predicate = this.$c().createFilter("m().items").withPredicate("v().n > p(0)", "m().p1").build();
		this.twoPredicates = this.$c()
			.createFilter("m().items")
			.withPredicate("v().n < p(0)", "m().p2a")
			.withPredicate("v().n > p(0)", "m().p2b")
			.build();
		this.sortThenPredicate = this.$c()
			.createFilter("m().items")
			.withSort("(a.n - b.n) * p(0)", "m().dir")
			.withPredicate("v().n > p(0)", "m().p3")
			.build();
		this.activeOnly = this.$c().createFilter("m().items").withPredicate("v().active").build();
		this.extended = this.activeOnly.extend().withPredicate("v().n > 60").build();
		this.limited = this.$c().createFilter("m().items").withSort("a.n - b.n").limited();
		this.paged = this.$c().createFilter("m().items").withPredicate("v().n > p(0)", "m().p6").withSort("b.n - a.n").paged();
	}

}

/** The expected items of every filter, computed with plain arrays. */
class Reference {

	public limit: number = null as unknown as number;

	public offset: number = 0;

	public page: number = 0;

	public pageSize: number = 10;

	public predicate(s: Subject): Item[] {
		return s.items.filter((i: Item) => i.n > s.p1);
	}

	public twoPredicates(s: Subject): Item[] {
		return s.items.filter((i: Item) => i.n < s.p2a).filter((i: Item) => i.n > s.p2b);
	}

	public sortThenPredicate(s: Subject): Item[] {
		return s.items
			.slice()
			.sort((a: Item, b: Item) => (a.n - b.n) * s.dir)
			.filter((i: Item) => i.n > s.p3);
	}

	public activeOnly(s: Subject): Item[] {
		return s.items.filter((i: Item) => i.active);
	}

	public extended(s: Subject): Item[] {
		return this.activeOnly(s).filter((i: Item) => i.n > 60);
	}

	public limited(s: Subject): Item[] {
		let result: Item[] = s.items
			.slice()
			.sort((a: Item, b: Item) => a.n - b.n)
			.slice(this.offset);

		if (this.limit !== null) {
			result = result.slice(0, this.limit);
		}

		return result;
	}

	public pagedParent(s: Subject): Item[] {
		return s.items.filter((i: Item) => i.n > s.p6).sort((a: Item, b: Item) => b.n - a.n);
	}

	public totalPages(s: Subject): number {
		return Math.ceil(this.pagedParent(s).length / this.pageSize);
	}

	public clampPage(s: Subject): void {
		const total: number = this.totalPages(s);

		if (this.page >= total) {
			this.page = total - 1;
		}

		if (this.page < 0) {
			this.page = 0;
		}
	}

	public paged(s: Subject): Item[] {
		return this.pagedParent(s).slice(this.page * this.pageSize, this.page * this.pageSize + this.pageSize);
	}

}

function check(s: Subject, r: Reference, context: string): void {
	const pairs: [string, Filter, Item[]][] = [
		["predicate", s.predicate, r.predicate(s)],
		["twoPredicates", s.twoPredicates, r.twoPredicates(s)],
		["sortThenPredicate", s.sortThenPredicate, r.sortThenPredicate(s)],
		["activeOnly", s.activeOnly, r.activeOnly(s)],
		["extended", s.extended, r.extended(s)],
		["limited", s.limited, r.limited(s)],
		["paged", s.paged, r.paged(s)]
	];

	for (const [name, filter, expected] of pairs) {
		const actual: Item[] = filter.items() as Item[];
		const same: boolean = actual.length === expected.length && actual.every((i: Item, index: number) => i === expected[index]);

		if (!same) {
			throw new Error(
				`${name} differs ${context}: expected ${JSON.stringify(expected.map((i: Item) => i.n))}, got ${JSON.stringify(actual.map((i: Item) => i.n))}`
			);
		}
	}

	expect(s.paged.getPage()).toBe(r.page);
	expect(s.paged.getTotalPages()).toBe(r.totalPages(s));
}

function run(seed: number): void {
	const next: () => number = random(seed);
	const int: (max: number) => number = (max: number) => Math.floor(next() * max);
	const s: Subject = new Harness<Subject>(() => new Subject()).start().getComponent();
	const r: Reference = new Reference();
	let nextId: number = 0;
	const create: () => Item = () => ({ id: nextId++, n: int(100), active: next() < 0.7 });

	for (let i: number = 0; i < 12; i++) {
		s.items.push(create());
	}

	s.$c().sync();
	s.build();
	check(s, r, `at seed ${seed}, before any operation`);

	const allowed: Operation[] = OPERATIONS.filter((o: Operation) => !EXCLUDED.includes(o));

	for (let step: number = 0; step < STEPS; step++) {
		const operation: Operation = allowed[int(allowed.length)];
		let listOrParameter: boolean = true;

		switch (operation) {
			case "push":
				s.items.push(create());
				break;
			case "splice":
				s.items.splice(int(s.items.length + 1), 1);
				break;
			case "move":
				if (s.items.length > 0) {
					const moved: Item[] = s.items.splice(int(s.items.length), 1);
					s.items.splice(int(s.items.length + 1), 0, moved[0]);
				}
				break;
			case "replace":
				s.items = s.items.slice().reverse();
				break;
			case "copy":
				// Copies alone are deep-equal to the list, so the source mediator sees no change; edit one of them too.
				s.items = s.items.map((i: Item) => ({ ...i }));

				if (s.items.length > 0) {
					s.items[int(s.items.length)].n += 1;
				}
				break;
			case "edit":
				if (s.items.length > 0) {
					s.items[int(s.items.length)].n = int(100);
				}
				break;
			case "toggle":
				if (s.items.length > 0) {
					const toggled: Item = s.items[int(s.items.length)];
					toggled.active = !toggled.active;
				}
				break;
			case "p1":
				s.p1 = int(100);
				break;
			case "p2a":
				s.p2a = int(100);
				break;
			case "p2b":
				s.p2b = int(100);
				break;
			case "dir":
				s.dir = -s.dir;
				break;
			case "p3":
				s.p3 = int(100);
				break;
			case "p6":
				s.p6 = int(100);
				break;
			case "limit":
				listOrParameter = false;
				r.limit = next() < 0.2 ? (null as unknown as number) : int(8);
				r.offset = int(6);
				s.limited.setLimitAndOffset(r.limit, r.offset);
				break;
			case "page":
				listOrParameter = false;
				r.page = int(8) - 1;
				s.paged.setPage(r.page);
				r.clampPage(s);
				break;
			case "size":
				listOrParameter = false;
				r.pageSize = 1 + int(5);
				s.paged.setPageSize(r.pageSize);
				r.clampPage(s);
				break;
		}

		s.$c().sync();

		if (listOrParameter) {
			r.clampPage(s);
		}

		check(s, r, `at seed ${seed}, step ${step} (${operation})`);
	}
}

describe("Filters / randomized comparison with plain arrays", () => {
	for (const seed of SEEDS) {
		test(`seed ${seed}`, () => {
			run(seed);
		});
	}
});
