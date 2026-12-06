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
import PredicatePhaseImpl from "filter/PredicatePhaseImpl";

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

describe("PredicatePhaseImpl", () => {
	test("logger is keyed predicate-phase-<id> and labeled Predicate: v() > 1", () => {
		const context: Context = createContext();
		const specimen: PredicatePhaseImpl = new PredicatePhaseImpl(
			new IdentityPhaseImpl(),
			"v() > 1",
			createWatchable(context),
			[]
		);
		const logger: Logger = loggerOf(specimen);

		expect(logger.getKey()).toMatch(new RegExp(`^predicate-phase-${ID}$`));
		expect(logger.getLabel()).toEqual("Predicate: v() > 1");
		expect((logger as ContextLoggerImpl).getLevel()).toEqual("ERROR");
	});

	test("evaluator logger is keyed indexed-evaluator-<id> and labeled with the expression", () => {
		const specimen: PredicatePhaseImpl = new PredicatePhaseImpl(
			new IdentityPhaseImpl(),
			"v() > 1",
			createWatchable(createContext()),
			[]
		);
		const logger: Logger = loggerOf((specimen as unknown as { evaluator: unknown }).evaluator);

		expect(logger.getKey()).toMatch(new RegExp(`^indexed-evaluator-${ID}$`));
		expect(logger.getLabel()).toEqual("IndexedEvaluator: v() > 1");
	});
});
