/*
 * Copyright (c) 2018-2026 The Cydran Team <https://cydran.io/>
 * SPDX-License-Identifier: MIT
 *
 * This file is part of Cydran and is licensed under the MIT License.
 * See the LICENSE file in the package root for details.
 */

import Logger from "log/Logger";
import Scope from "scope/Scope";
import ScopeImpl from "scope/ScopeImpl";
import { requireNotNull } from "util/Utils";

class ComparisonEvaluator {

	private expression: string;

	private logger: Logger;

	private code: string;

	/** The compiled code, created on the first call and reused; null until then or while it fails to compile. */
	private fn: (...args: unknown[]) => unknown;

	private scope: ScopeImpl;

	constructor(expression: string, scope: Scope, logr: Logger) {
		this.logger = logr;
		this.expression = requireNotNull(expression, "expression");
		this.scope = requireNotNull(scope as ScopeImpl, "scope");
		this.code = `
			'use strict';
			return (function(a, b, p, s) {
				return (${this.expression});
			})(arguments[0], arguments[1], arguments[2], arguments[3]);
		`;
		this.fn = null;
	}

	public compare(first: unknown, second: unknown, values: (() => unknown)[]): number {
		let result: number = 0;
		const valueFn: (index: number) => unknown = (i) => values[i]();
		const scopeFn: () => unknown = () => this.scope.getItemsCopy();

		try {
			if (this.fn === null) {
				this.fn = Function(this.code) as (...args: unknown[]) => unknown;
			}

			result = this.fn.apply({}, [first, second, valueFn, scopeFn]) as number;
		} catch (e) {
			this.logger.ifError(
				() =>
					`(${e.name}) thrown invoking behavior expression: ${this.expression}\n\nCode:\n${this.code}\nMessage: ${e.message}`,
				e
			);
		}

		return result;
	}

}

export default ComparisonEvaluator;
