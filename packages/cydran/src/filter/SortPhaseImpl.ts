/*
 * Copyright (c) 2018-2026 The Cydran Team <https://cydran.io/>
 * SPDX-License-Identifier: MIT
 *
 * This file is part of Cydran and is licensed under the MIT License.
 * See the LICENSE file in the package root for details.
 */

import Phase from "filter/Phase";
import AbstractPhaseImpl from "filter/AbstractPhaseImpl";
import Watchable from "interface/ables/Watchable";
import Provider from "interface/Provider";
import WatcherImpl from "digest/WatcherImpl";
import ScopeImpl from "scope/ScopeImpl";
import { requireNotNull } from "util/Utils";
import ComparisonEvaluator from "eval/ComparisonEvaluator";
import ContextLoggerImpl from "log/ContextLoggerImpl";
import { IdGenerator } from "util/IdGenerator";
import { ListItem } from "CydranTypes";

class SortPhaseImpl extends AbstractPhaseImpl {

	private evaluator: ComparisonEvaluator;

	private valueFunctions: (() => unknown)[];

	constructor(previous: Phase, expression: string, watchable: Watchable, parameterExpressions: string[]) {
		super("sort", `Sort: ${expression}`, previous, watchable);
		requireNotNull(expression, "expression");
		this.evaluator = new ComparisonEvaluator(
			expression,
			watchable.getWatchScope() as ScopeImpl,
			new ContextLoggerImpl(
				() => watchable.getContext(),
				`comparison-evaluator-${IdGenerator.generate()}`,
				`ComparisonEvaluator: ${expression}`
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
		this.getLogger().ifTrace(() => this.loggerPayload("Before sort", items));

		items.sort((first: ListItem, second: ListItem) => this.evaluator.compare(first, second, this.valueFunctions));

		this.getLogger().ifTrace(() => this.loggerPayload("After sort", items));

		return items;
	}

}

export default SortPhaseImpl;
