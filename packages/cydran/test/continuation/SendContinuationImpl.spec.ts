/*
 * Copyright (c) 2018-2026 The Cydran Team <https://cydran.io/>
 * SPDX-License-Identifier: MIT
 *
 * This file is part of Cydran and is licensed under the MIT License.
 * See the LICENSE file in the package root for details.
 */

import { describe, expect, jest, test } from "@jest/globals";
import ComponentInternals from "component/ComponentInternals";
import SendContinuationImpl from "continuation/SendContinuationImpl";
import { INTERNAL_CHANNEL_NAME, ToComponents, ToContexts } from "CydranConstants";

function createInternals(): ComponentInternals {
	return {
		send: jest.fn(),
		sendToComponents: jest.fn(),
		message: jest.fn()
	} as unknown as ComponentInternals;
}

describe("SendContinuationImpl", () => {
	test("toContexts sends over the contexts on the internal channel", () => {
		const internals: ComponentInternals = createInternals();
		new SendContinuationImpl(internals, "message", "payload", undefined).toContexts(ToContexts.GLOBALLY);

		expect(internals.send).toHaveBeenCalledWith(ToContexts.GLOBALLY, INTERNAL_CHANNEL_NAME, "message", "payload", undefined);
	});

	test("toComponents sends over the components on the internal channel", () => {
		const internals: ComponentInternals = createInternals();
		new SendContinuationImpl(internals, "message", "payload", undefined).toComponents(ToComponents.DESCENDANTS);

		expect(internals.sendToComponents).toHaveBeenCalledWith(
			ToComponents.DESCENDANTS,
			INTERNAL_CHANNEL_NAME,
			"message",
			"payload",
			undefined
		);
	});

	test("onChannel continues with the given channel", () => {
		const internals: ComponentInternals = createInternals();
		new SendContinuationImpl(internals, "message", "payload", undefined).onChannel("channel").toComponents(ToComponents.ROOT);

		expect(internals.sendToComponents).toHaveBeenCalledWith(ToComponents.ROOT, "channel", "message", "payload", undefined);
	});
});
