/*
 * Copyright (c) 2018-2026 The Cydran Team <https://cydran.io/>
 * SPDX-License-Identifier: MIT
 *
 * This file is part of Cydran and is licensed under the MIT License.
 * See the LICENSE file in the package root for details.
 */

import { CallBackThisObject } from "CydranTypes";

/**
 * Fallback access to the properties of a context, with the keys given on each call.
 */
interface PropertyFallbackAccess {

	/**
	 * Registers a method of thisObject, by name, to be called when the effective value across the fallback chain changes
	 * @param thisObject object owning the method
	 * @param name name of the method
	 * @param preferredKey preferred property key
	 * @param prefix optional prefix kept in the fallback chain
	 */
	subscribe(thisObject: CallBackThisObject, name: string, preferredKey: string, prefix?: string): void;

	/**
	 * Gets the value of the preferred key, falling back to the more general keys
	 * @param preferredKey preferred property key
	 * @param prefix optional prefix kept in the fallback chain
	 * @returns the resolved value
	 */
	get<T>(preferredKey: string, prefix?: string): T;

}

export default PropertyFallbackAccess;
