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
import IdentityPhaseImpl from "filter/IdentityPhaseImpl";
import SimplePredicatePhaseImpl from "filter/SimplePredicatePhaseImpl";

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

describe("SimplePredicatePhaseImpl", () => {
	test("logger is keyed simple-predicate-phase-<id> and labeled SimplePredicate", () => {
		const context: Context = createContext();
		const specimen: SimplePredicatePhaseImpl = new SimplePredicatePhaseImpl(
			new IdentityPhaseImpl(),
			() => true,
			createWatchable(context)
		);
		const logger: Logger = loggerOf(specimen);

		expect(logger.getKey()).toMatch(new RegExp(`^simple-predicate-phase-${ID}$`));
		expect(logger.getLabel()).toEqual("SimplePredicate");
		expect((logger as ContextLoggerImpl).getLevel()).toEqual("ERROR");
	});
});
