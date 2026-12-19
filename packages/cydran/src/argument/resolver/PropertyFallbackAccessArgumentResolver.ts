/*
 * Copyright (c) 2018-2026 The Cydran Team <https://cydran.io/>
 * SPDX-License-Identifier: MIT
 *
 * This file is part of Cydran and is licensed under the MIT License.
 * See the LICENSE file in the package root for details.
 */

import ArgumentResolver from "argument/ArgumentResolver";
import { Context } from "context/Context";
import { CallBackThisObject } from "CydranTypes";
import PropertyFallbackAccess from "properties/PropertyFallbackAccess";

class PropertyFallbackAccessArgumentResolver implements ArgumentResolver<PropertyFallbackAccess> {

	public resolve(context: Context): PropertyFallbackAccess {
		const access: PropertyFallbackAccess = {
			subscribe: (thisObject: CallBackThisObject, name: string, preferredKey: string, prefix?: string): void => {
				context.getProperties().addFallbackObserver(thisObject, name, preferredKey, prefix);
			},
			get: <T,>(preferredKey: string, prefix?: string): T => {
				return context.getProperties().getWithFallback<T>(preferredKey, prefix);
			}
		};

		return access;
	}

	// eslint-disable-next-line @typescript-eslint/no-unused-vars
	public postProcess(context: Context, targetObject: object, param: unknown): void {
		// Intentionally do nothing
	}

}

export default PropertyFallbackAccessArgumentResolver;
