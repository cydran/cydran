/*
 * Copyright (c) 2018-2026 The Cydran Team <https://cydran.io/>
 * SPDX-License-Identifier: MIT
 *
 * This file is part of Cydran and is licensed under the MIT License.
 * See the LICENSE file in the package root for details.
 */

import { Context } from "context/Context";
import { concat, requireValid } from "util/Utils";
import ArgumentResolver from "argument/ArgumentResolver";
import { REQUESTABLE_OBJECT_PATH } from "CydranConstants";
import { PropertyProvider } from "CydranTypes";

class ProviderArgumentResolver implements ArgumentResolver<PropertyProvider<unknown>> {

	private path: string;

	constructor(path: string) {
		this.path = requireValid(path, "path", REQUESTABLE_OBJECT_PATH);
	}

	public resolve(context: Context): PropertyProvider<unknown> {
		return (...passedArguments: unknown[]) => {
			const argsToPass: unknown[] = concat([this.path], passedArguments);

			// eslint-disable-next-line prefer-spread
			return context.getObject.apply(context, argsToPass);
		};
	}

	// eslint-disable-next-line @typescript-eslint/no-unused-vars
	public postProcess(context: Context, targetObject: unknown, param: unknown): void {
		// Intentionally do nothing
	}

}

export default ProviderArgumentResolver;
