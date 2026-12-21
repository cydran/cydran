/*
 * Copyright (c) 2018-2026 The Cydran Team <https://cydran.io/>
 * SPDX-License-Identifier: MIT
 *
 * This file is part of Cydran and is licensed under the MIT License.
 * See the LICENSE file in the package root for details.
 */

import { Context } from "context/Context";
import { concat, defaulted, requireValid } from "util/Utils";
import ArgumentResolver from "argument/ArgumentResolver";
import { REQUESTABLE_OBJECT_PATH } from "CydranConstants";
import { InstanceArgument } from "CydranTypes";

class ObjectArgumentResolver implements ArgumentResolver<unknown> {

	private path: string;

	private instanceArguments: InstanceArgument[];

	constructor(path: string, instanceArguments: InstanceArgument[]) {
		this.path = requireValid(path, "path", REQUESTABLE_OBJECT_PATH);
		this.instanceArguments = defaulted(instanceArguments, []);
	}

	public resolve(context: Context): unknown {
		const argsToPass: unknown[] = concat([this.path], this.instanceArguments);

		// eslint-disable-next-line prefer-spread
		return context.getObject.apply(context, argsToPass);
	}

	// eslint-disable-next-line @typescript-eslint/no-unused-vars
	public postProcess(context: Context, targetObject: object, param: unknown): void {
		// Intentionally do nothing
	}

}

export default ObjectArgumentResolver;
