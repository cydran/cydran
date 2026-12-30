/*
 * Copyright (c) 2018-2026 The Cydran Team <https://cydran.io/>
 * SPDX-License-Identifier: MIT
 *
 * This file is part of Cydran and is licensed under the MIT License.
 * See the LICENSE file in the package root for details.
 */

import { ToComponents, ToContexts } from "CydranConstants";

interface DestinationContinuation {

	/**
	 * Sends the message over the context hierarchy.
	 * @param propagation The contexts to send the message to, relative to the sender's context
	 */
	toContexts(propagation: ToContexts): void;

	/**
	 * Sends the message over the component hierarchy (components in regions, series, and c-each).
	 * @param propagation The components to send the message to, relative to the sending component
	 */
	toComponents(propagation: ToComponents): void;

	toSelf(): void;

}

export default DestinationContinuation;
