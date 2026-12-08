/*
 * Copyright (c) 2018-2026 The Cydran Team <https://cydran.io/>
 * SPDX-License-Identifier: MIT
 *
 * This file is part of Cydran and is licensed under the MIT License.
 * See the LICENSE file in the package root for details.
 */

import { describe, expect, jest, test } from "@jest/globals";
import BehaviorInternals from "behavior/BehaviorInternals";
import BehaviorMessageContinuationImpl from "behavior/BehaviorMessageContinuationImpl";
import { INTERNAL_CHANNEL_NAME, ToComponents, ToContexts } from "CydranConstants";

type Internals = BehaviorInternals<unknown, HTMLElement | Text, unknown>;

function createInternals(): Internals {
	return {
		send: jest.fn(),
		sendToComponents: jest.fn(),
		message: jest.fn()
	} as unknown as Internals;
}

describe("BehaviorMessageContinuationImpl", () => {
	test("toContexts passes startFrom on", () => {
		const internals: Internals = createInternals();
		new BehaviorMessageContinuationImpl(internals, "message", "payload", "path").toContexts(ToContexts.PARENT);

		expect(internals.send).toHaveBeenCalledWith(ToContexts.PARENT, INTERNAL_CHANNEL_NAME, "message", "payload", "path");
	});

	test("toComponents passes startFrom on, for the component to reject", () => {
		const internals: Internals = createInternals();
		new BehaviorMessageContinuationImpl(internals, "message", "payload", "path").toComponents(ToComponents.PARENT);

		expect(internals.sendToComponents).toHaveBeenCalledWith(
			ToComponents.PARENT,
			INTERNAL_CHANNEL_NAME,
			"message",
			"payload",
			"path"
		);
	});

	test("onChannel continues with the given channel", () => {
		const internals: Internals = createInternals();
		new BehaviorMessageContinuationImpl(internals, "message", "payload", undefined)
			.onChannel("channel")
			.toComponents(ToComponents.IMMEDIATE_CHILDREN);

		expect(internals.sendToComponents).toHaveBeenCalledWith(
			ToComponents.IMMEDIATE_CHILDREN,
			"channel",
			"message",
			"payload",
			undefined
		);
	});
});
