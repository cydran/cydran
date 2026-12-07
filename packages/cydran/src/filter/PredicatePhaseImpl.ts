/*
 * Copyright (c) 2018-2026 The Cydran Team <https://cydran.io/>
 * SPDX-License-Identifier: MIT
 *
 * This file is part of Cydran and is licensed under the MIT License.
 * See the LICENSE file in the package root for details.
 */

import Phase from "filter/Phase";
import AbstractPhaseImpl from "filter/AbstractPhaseImpl";
import IndexedEvaluator from "eval/IndexedEvaluator";
import Watchable from "interface/ables/Watchable";
import Provider from "interface/Provider";
import WatcherImpl from "digest/WatcherImpl";
import ScopeImpl from "scope/ScopeImpl";
import { requireNotNull } from "util/Utils";
import { asBoolean } from "util/AsFunctions";
import ContextLoggerImpl from "log/ContextLoggerImpl";
import { IdGenerator } from "util/IdGenerator";
import { ListItem } from "CydranTypes";

class PredicatePhaseImpl extends AbstractPhaseImpl {

	private evaluator: IndexedEvaluator<boolean>;

	private valueFunctions: (() => unknown)[];

	constructor(previous: Phase, expression: string, watchable: Watchable, parameterExpressions: string[]) {
		super("predicate", `Predicate: ${expression}`, previous, watchable);
		requireNotNull(expression, "expression");
		this.evaluator = new IndexedEvaluator(
			expression,
			watchable.getWatchScope() as ScopeImpl,
			asBoolean,
			new ContextLoggerImpl(
				() => watchable.getContext(),
				`indexed-evaluator-${IdGenerator.generate()}`,
				`IndexedEvaluator: ${expression}`
			)
		);
		this.valueFunctions = [];

		// eslint-disable-next-line:prefer-for-of
		for (let i = 0; i < parameterExpressions.length; i++) {
			const parameterExpression: string = parameterExpressions[i];
			const watcher: Provider<unknown> = new WatcherImpl<unknown>(watchable, parameterExpression).addCallback(
				this,
				this.onChange
			);
			this.valueFunctions.push(() => watcher.get());
		}
	}

	protected execute(items: ListItem[]): ListItem[] {
		const result: ListItem[] = [];

		this.getLogger().ifTrace(() => this.loggerPayload("Before predicate filtration", items));

		// eslint-disable-next-line:prefer-for-of
		for (let i = 0; i < items.length; i++) {
			const current: ListItem = items[i];

			if (this.evaluator.test(current, i, this.valueFunctions)) {
				result.push(current);
			}
		}

		this.getLogger().ifTrace(() => this.loggerPayload("After predicate filtration", result));

		return result;
	}

}

export default PredicatePhaseImpl;
