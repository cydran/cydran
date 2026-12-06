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
import { Filter } from "filter/Filter";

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
