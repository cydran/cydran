/*
 * Copyright (c) 2018-2027 The Cydran Team <https://cydran.io/>
 * SPDX-License-Identifier: MIT
 *
 * This file is part of Cydran and is licensed under the MIT License.
 * See the LICENSE file in the package root for details.
 */

import { Nestable } from "context/Context";

/**
 * A region or series that holds components. When a component it holds is placed somewhere else, the new container asks
 * it to let the component go.
 */
interface ComponentHolder {

	/**
	 * Throws when the component may not leave this holder, such as a locked region.
	 */
	guardRemoval(component: Nestable): void;

	/**
	 * Takes the component out of this holder, as a clear or a removal would.
	 */
	removeHeld(component: Nestable): void;

}

export default ComponentHolder;
