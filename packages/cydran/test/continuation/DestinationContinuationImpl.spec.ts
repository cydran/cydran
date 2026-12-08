/*
 * Copyright (c) 2018-2026 The Cydran Team <https://cydran.io/>
 * SPDX-License-Identifier: MIT
 *
 * This file is part of Cydran and is licensed under the MIT License.
 * See the LICENSE file in the package root for details.
 */

import { describe, expect, jest, test } from "@jest/globals";
import ComponentInternals from "component/ComponentInternals";
import DestinationContinuationImpl from "continuation/DestinationContinuationImpl";
import { ToComponents, ToContexts } from "CydranConstants";

function createInternals(): ComponentInternals {
	return {
		send: jest.fn(),
		sendToComponents: jest.fn(),
		message: jest.fn()
	} as unknown as ComponentInternals;
}

describe("DestinationContinuationImpl", () => {
	test("toContexts sends over the contexts on the channel", () => {
		const internals: ComponentInternals = createInternals();
		new DestinationContinuationImpl(internals, "channel", "message", "payload", "path").toContexts(ToContexts.DESCENDANTS);

		expect(internals.send).toHaveBeenCalledWith(ToContexts.DESCENDANTS, "channel", "message", "payload", "path");
		expect(internals.sendToComponents).not.toHaveBeenCalled();
	});

	test("toComponents sends over the components on the channel", () => {
		const internals: ComponentInternals = createInternals();
		new DestinationContinuationImpl(internals, "channel", "message", "payload", undefined).toComponents(ToComponents.PARENT);

		expect(internals.sendToComponents).toHaveBeenCalledWith(ToComponents.PARENT, "channel", "message", "payload", undefined);
		expect(internals.send).not.toHaveBeenCalled();
	});

	test("toSelf messages the sender on the channel", () => {
		const internals: ComponentInternals = createInternals();
		new DestinationContinuationImpl(internals, "channel", "message", "payload", undefined).toSelf();

		expect(internals.message).toHaveBeenCalledWith("channel", "message", "payload");
	});
});
