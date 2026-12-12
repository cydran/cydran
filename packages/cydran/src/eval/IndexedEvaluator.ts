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

import { asIdentity } from "util/AsFunctions";
import { isDefined, requireNotNull } from "util/Utils";
import { ModelValue } from "CydranTypes";

class IndexedEvaluator<T> {

	private expression: string;

	private logger: Logger;

	private code: string;

	/** The compiled code, created on the first call and reused; null until then or while it fails to compile. */
	private fn: (...args: unknown[]) => unknown;

	private reducerFn: (input: ModelValue) => T;

	private scope: ScopeImpl;

	constructor(expression: string, scope: Scope, reducerFn: (input: ModelValue) => T, logger: Logger) {
		this.reducerFn = isDefined(reducerFn) ? reducerFn : (asIdentity as (input: ModelValue) => T);
		this.logger = logger;
		this.expression = requireNotNull(expression, "expression");
		this.scope = requireNotNull(scope as ScopeImpl, "scope");
		this.code = `
			'use strict';
			return (function(v, $index, p, s) {
				return (${this.expression});
			})(arguments[0], arguments[1], arguments[2], arguments[3]);
		`;
		this.fn = null;
	}

	public test(subject: unknown, index: number, values: (() => unknown)[]): T {
		let value: T = null;
		const subjectFn: () => unknown = () => subject;
		const valueFn: (index: number) => unknown = (i) => values[i]();
		const scopeFn: () => unknown = () => this.scope.getItemsCopy();

		try {
			if (this.fn === null) {
				this.fn = Function(this.code) as (...args: unknown[]) => unknown;
			}

			value = this.fn.apply({}, [subjectFn, index, valueFn, scopeFn]) as T;
		} catch (e) {
			this.logger.ifError(
				() =>
					`(${e.name}) thrown invoking behavior expression: ${this.expression}\n\nCode:\n${this.code}\nMessage: ${e.message}`,
				e
			);
		}

		const result = this.reducerFn(value);

		return result;
	}

}

export default IndexedEvaluator;
