/*
 * Copyright (c) 2018-2026 The Cydran Team <https://cydran.io/>
 * SPDX-License-Identifier: MIT
 *
 * This file is part of Cydran and is licensed under the MIT License.
 * See the LICENSE file in the package root for details.
 */

import { Component, ToContexts } from "@cydran/cydran";
import { Harness } from "@cydran/testsupport";
import { afterEach, describe, expect, jest, test } from "@jest/globals";

const LIMIT: number = 5;

/** A component whose watch on m().count raises count until it reaches `settleAt`. */
class Counter extends Component {

	public count: number = 0;

	public calls: number = 0;

	public settleAt: number = Number.MAX_SAFE_INTEGER;

	constructor() {
		super('<div><p data-testid="count">{{m().count}}</p><button c-onclick="m().bump()">Bump</button></div>');
	}

	public onMount(): void {
		this.$c().onExpressionValueChange("m().count").invoke("onCount");
		this.$c().onMessage("bump").forChannel("counter").invoke("bump");
	}

	public onCount(previous: number, current: number): void {
		this.calls++;

		if (current < this.settleAt) {
			this.count = current + 1;
		}
	}

	public bump(): void {
		this.count++;
	}

}

function start(properties: Record<string, unknown> = { "cydran.digest.maxEvaluations": LIMIT }): Harness<Counter> {
	const harness: Harness<Counter> = new Harness<Counter>(() => new Counter(), properties);
	harness.start();

	return harness;
}

function thrownBy(fn: () => void): Error | null {
	let error: Error | null = null;

	try {
		fn();
	} catch (e) {
		error = e as Error;
	}

	return error;
}

describe("The digest limit", () => {
	afterEach(() => {
		jest.restoreAllMocks();
	});

	test("a watch that keeps changing its own value makes sync() throw a DigestLoopError", () => {
		const counter: Counter = start().getComponent();
		counter.count = 1;
		const error: Error | null = thrownBy(() => counter.$c().sync());
		expect(error?.name).toBe("DigestLoopError");
		expect(error?.message).toContain("Counter");
		expect(error?.message).toContain(`${LIMIT} passes`);
		expect(counter.calls).toBe(LIMIT);
	});

	test("the last pass is still shown when the limit is reached", () => {
		const harness: Harness<Counter> = start();
		const counter: Counter = harness.getComponent();
		counter.count = 1;
		thrownBy(() => counter.$c().sync());
		harness.forTestId("count").expect().textContent().toEqual(String(LIMIT));
	});

	test("a watch that settles on the last allowed pass doesn't throw", () => {
		const harness: Harness<Counter> = start();
		const counter: Counter = harness.getComponent();
		counter.settleAt = LIMIT - 1;
		counter.count = 1;
		expect(() => counter.$c().sync()).not.toThrow();
		expect(counter.calls).toBe(LIMIT - 1);
		harness
			.forTestId("count")
			.expect()
			.textContent()
			.toEqual(String(LIMIT - 1));
	});

	test("a watch that changes a value once settles within the default limit", () => {
		const harness: Harness<Counter> = start({});
		const counter: Counter = harness.getComponent();
		counter.settleAt = 2;
		counter.count = 1;
		expect(() => counter.$c().sync()).not.toThrow();
		harness.forTestId("count").expect().textContent().toEqual("2");
	});

	test("a loop started by a message handler reaches the sender", () => {
		const harness: Harness<Counter> = start();
		const error: Error | null = thrownBy(() => harness.getContext().send(ToContexts.CONTEXT, "counter", "bump"));
		expect(error?.name).toBe("DigestLoopError");
		expect(harness.getComponent().calls).toBe(LIMIT);
	});

	test("a loop started by a c-on handler is logged once and doesn't reach the click", () => {
		const logged: string[] = [];
		jest.spyOn(console, "log").mockImplementation((...args: unknown[]) => {
			logged.push(args.map(String).join(" "));
		});
		const harness: Harness<Counter> = start();
		expect(() => harness.forText("Bump").get().click()).not.toThrow();
		expect(logged.filter((line: string) => line.includes("DigestLoopError"))).toHaveLength(1);
		expect(harness.getComponent().calls).toBe(LIMIT);
	});
});
