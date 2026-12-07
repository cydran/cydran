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
import WatcherImpl from "digest/WatcherImpl";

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

describe("WatcherImpl", () => {
	test("logger is keyed watcher-<id> and labeled with the expression", () => {
		const logger: Logger = loggerOf(new WatcherImpl(createWatchable(createContext()), "m().items"));

		expect(logger.getKey()).toMatch(new RegExp(`^watcher-${ID}$`));
		expect(logger.getLabel()).toEqual("Watcher: m().items");
		expect((logger as ContextLoggerImpl).getLevel()).toEqual("ERROR");
	});

	test("two watchers get different keys", () => {
		const watchable: Watchable = createWatchable(createContext());

		expect(loggerOf(new WatcherImpl(watchable, "m().a")).getKey()).not.toEqual(
			loggerOf(new WatcherImpl(watchable, "m().a")).getKey()
		);
	});
});
