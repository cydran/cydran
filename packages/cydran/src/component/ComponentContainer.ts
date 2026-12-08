/*
 * Copyright (c) 2018-2026 The Cydran Team <https://cydran.io/>
 * SPDX-License-Identifier: MIT
 *
 * This file is part of Cydran and is licensed under the MIT License.
 * See the LICENSE file in the package root for details.
 */

import { Nestable } from "context/Context";

/**
 * Implemented by a behavior that holds components of its own, such as c-each, so that they count as children of the
 * component the behavior is on.
 */
interface ComponentContainer {

	/**
	 * Adds the components this behavior holds to the given list.
	 * @param components The list to add to
	 */
	requestChildComponents(components: Nestable[]): void;

}

function isComponentContainer(value: unknown): value is ComponentContainer {
	return value !== null && value !== undefined && typeof (value as ComponentContainer).requestChildComponents === "function";
}

export { isComponentContainer };

export default ComponentContainer;
