/*
 * Copyright (c) 2018-2026 The Cydran Team <https://cydran.io/>
 * SPDX-License-Identifier: MIT
 *
 * This file is part of Cydran and is licensed under the MIT License.
 * See the LICENSE file in the package root for details.
 */

import { describe, expect, test } from "@jest/globals";
import ReceiverImpl from "message/ReceiverImpl";
import { MessagePayload } from "CydranTypes";
import { UnknownMethodError } from "error/Errors";

class Target {

	public calls: string[] = [];

	public onAdded(payload: MessagePayload): void {
		this.calls.push("added:" + JSON.stringify(payload));
	}

	public onRemoved(payload: MessagePayload): void {
		this.calls.push("removed:" + JSON.stringify(payload));
	}

}

describe("ReceiverImpl", () => {
	test("with a target, invoke resolves the name at once and messages reach the method", () => {
		const target: Target = new Target();
		const specimen: ReceiverImpl = new ReceiverImpl(target);

		specimen.on("added").forChannel("cart").invoke("onAdded");
		specimen.message("cart", "added", { quantity: 2 });

		expect(target.calls).toEqual(['added:{"quantity":2}']);
	});

	test("with a target, an unknown name throws an UnknownMethodError at invoke", () => {
		const specimen: ReceiverImpl = new ReceiverImpl(new Target());

		expect(() => specimen.on("added").forChannel("cart").invoke("noSuchMethod")).toThrow(UnknownMethodError);
	});

	test("subscriptions made without a target are held and registered, in order, when the target is set", () => {
		const target: Target = new Target();
		const specimen: ReceiverImpl = new ReceiverImpl(null);

		specimen.on("added").forChannel("cart").invoke("onAdded");
		specimen.on("removed").forChannel("cart").invoke("onRemoved");
		specimen.message("cart", "added", { quantity: 1 });

		expect(target.calls).toEqual([]);

		specimen.setTarget(target);
		specimen.message("cart", "added", { quantity: 3 });
		specimen.message("cart", "removed", { quantity: 1 });

		expect(target.calls).toEqual(['added:{"quantity":3}', 'removed:{"quantity":1}']);
	});

	test("a held subscription without a channel uses the default channel", () => {
		const target: Target = new Target();
		const specimen: ReceiverImpl = new ReceiverImpl(null);

		specimen.on("added").invoke("onAdded");
		specimen.setTarget(target);
		specimen.message("cart", "added", { quantity: 1 });

		expect(target.calls).toEqual([]);
	});

	test("a held unknown name throws an UnknownMethodError when the target is set", () => {
		const specimen: ReceiverImpl = new ReceiverImpl(null);

		specimen.on("added").forChannel("cart").invoke("noSuchMethod");

		expect(() => specimen.setTarget(new Target())).toThrow(UnknownMethodError);
	});

	test("held subscriptions are dropped by $release", () => {
		const target: Target = new Target();
		const specimen: ReceiverImpl = new ReceiverImpl(null);

		specimen.on("added").forChannel("cart").invoke("onAdded");
		specimen.$release();
		specimen.setTarget(target);
		specimen.message("cart", "added", { quantity: 1 });

		expect(target.calls).toEqual([]);
	});
});
