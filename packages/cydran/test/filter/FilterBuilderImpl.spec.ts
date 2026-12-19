/*
 * Copyright (c) 2018-2026 The Cydran Team <https://cydran.io/>
 * SPDX-License-Identifier: MIT
 *
 * This file is part of Cydran and is licensed under the MIT License.
 * See the LICENSE file in the package root for details.
 */

import { describe, expect, test } from "@jest/globals";
import { Context } from "context/Context";
import GlobalContextImpl from "context/GlobalContextImpl";
import Watchable from "interface/ables/Watchable";
import ScopeImpl from "scope/ScopeImpl";
import ContextLoggerImpl from "log/ContextLoggerImpl";
import Logger from "log/Logger";
import FilterBuilderImpl from "filter/FilterBuilderImpl";
import WatcherImpl from "digest/WatcherImpl";
import { Filter, PagedFilter } from "filter/Filter";
import Watcher from "digest/Watcher";
import { ListItem } from "CydranTypes";

const ID: string = "\\d+-\\d+-\\d+";

function createContext(): Context {
	const context: Context = new GlobalContextImpl().createChild();
	context.getProperties().load({ "cydran.logging.level": "error" });

	return context;
}

function createWatchable(context: Context): Watchable {
	return {
		onExpressionValueChange: () => {
			// Intentionally do nothing
		},
		evaluate: <T,>() => [] as T,
		getWatchScope: () => new ScopeImpl(),
		getContext: () => context
	};
}

function loggerOf(target: unknown): Logger {
	return (target as { logger: Logger }).logger;
}

describe("FilterBuilderImpl", () => {
	function createBuilder(context: Context): FilterBuilderImpl {
		const watchable: Watchable = createWatchable(context);

		return new FilterBuilderImpl(watchable, new WatcherImpl(watchable, "m().items"));
	}

	test("filter logger is keyed filter-<id> and labeled with its id", () => {
		const logger: Logger = loggerOf(createBuilder(createContext()).build());

		expect(logger.getKey()).toMatch(new RegExp(`^filter-${ID}$`));
		expect(logger.getLabel()).toEqual("Filter " + logger.getKey().substring("filter-".length));
		expect((logger as ContextLoggerImpl).getLevel()).toEqual("ERROR");
	});

	test("limit-offset filter logger is keyed limit-offset-filter-<id>", () => {
		const logger: Logger = loggerOf(createBuilder(createContext()).limited());

		expect(logger.getKey()).toMatch(new RegExp(`^limit-offset-filter-${ID}$`));
		expect(logger.getLabel()).toEqual("LimitOffsetFilter " + logger.getKey().substring("limit-offset-filter-".length));
	});

	test("paged filter logger is keyed paged-filter-<id>", () => {
		const logger: Logger = loggerOf(createBuilder(createContext()).paged());

		expect(logger.getKey()).toMatch(new RegExp(`^paged-filter-${ID}$`));
		expect(logger.getLabel()).toEqual("PagedFilter " + logger.getKey().substring("paged-filter-".length));
	});

	test("two filters get different keys", () => {
		const builder: FilterBuilderImpl = createBuilder(createContext());
		const first: Filter = builder.build();
		const second: Filter = builder.build();

		expect(loggerOf(first).getKey()).not.toEqual(loggerOf(second).getKey());
	});
});

/** A source the test changes by hand: set the list, then call notify(). */
class Source implements Watcher<ListItem[]> {

	public list: ListItem[] = [];

	private callbacks: (() => void)[] = [];

	public get(): ListItem[] {
		return this.list;
	}

	public addCallback(thisObject: unknown, callback: () => void): Watcher<ListItem[]> {
		this.callbacks.push(callback);

		return this;
	}

	public notify(): void {
		this.callbacks.forEach((callback: () => void) => callback());
	}

}

describe("FilterBuilderImpl refresh", () => {
	function createFilter(source: Source): FilterBuilderImpl {
		return new FilterBuilderImpl(createWatchable(createContext()), source);
	}

	test("a refresh notifies the callbacks even when the items are the same", () => {
		const source: Source = new Source();
		source.list = [1, 2, 3];
		const filter: Filter = createFilter(source).build();
		let calls: number = 0;
		(filter as unknown as Watcher<ListItem[]>).addCallback({}, () => calls++);
		source.notify();
		source.notify();

		expect(calls).toBe(2);
		expect(filter.items()).toEqual([1, 2, 3]);
	});

	test("an extended filter runs its phases on every refresh of its parent", () => {
		const items: { n: number }[] = [{ n: 1 }, { n: 2 }];
		const source: Source = new Source();
		source.list = items;
		const parent: Filter = createFilter(source).build();
		const extended: Filter = parent
			.extend()
			.withSimplePredicate((index: number, value: ListItem) => (value as { n: number }).n > 5)
			.build();

		expect(extended.items()).toEqual([]);

		items[0].n = 8;
		source.notify();

		expect(extended.items()).toEqual([items[0]]);
	});

	test("the source array is not modified", () => {
		const source: Source = new Source();
		source.list = [3, 1, 2];
		const filter: Filter = createFilter(source)
			.withPhase((input: ListItem[]) => input.sort())
			.build();

		expect(filter.items()).toEqual([1, 2, 3]);
		expect(source.list).toEqual([3, 1, 2]);
	});
});

describe("FilterBuilderImpl paged", () => {
	function createPaged(source: Source): PagedFilter {
		return new FilterBuilderImpl(createWatchable(createContext()), source).paged();
	}

	test("the page window sits directly on the parent filter", () => {
		const source: Source = new Source();
		source.list = [1, 2, 3, 4, 5, 6, 7];
		const paged: PagedFilter = createPaged(source);
		const limited: unknown = (paged as unknown as { limited: unknown }).limited;
		const parent: unknown = (paged as unknown as { parent: unknown }).parent;

		expect((limited as { parent: unknown }).parent).toBe(parent);
	});

	test("setPageSize keeps the page within the last page", () => {
		const source: Source = new Source();
		source.list = [1, 2, 3, 4, 5, 6, 7];
		const paged: PagedFilter = createPaged(source);
		paged.setPageSize(3);
		paged.setPage(2);
		paged.setPageSize(5);

		expect(paged.getPage()).toBe(1);
		expect(paged.items()).toEqual([6, 7]);
		expect(paged.isAtEnd()).toBe(true);
	});

	test("the page follows the parent when the list shrinks", () => {
		const source: Source = new Source();
		source.list = [1, 2, 3, 4, 5, 6, 7];
		const paged: PagedFilter = createPaged(source);
		paged.setPageSize(3);
		paged.setPage(2);
		source.list = [1, 2, 3, 4];
		source.notify();

		expect(paged.getPage()).toBe(1);
		expect(paged.items()).toEqual([4]);
	});
});
