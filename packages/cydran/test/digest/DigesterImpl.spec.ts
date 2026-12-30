/*
 * Copyright (c) 2018-2026 The Cydran Team <https://cydran.io/>
 * SPDX-License-Identifier: MIT
 *
 * This file is part of Cydran and is licensed under the MIT License.
 * See the LICENSE file in the package root for details.
 */

import { describe, expect, test } from "@jest/globals";
import DigesterImpl from "digest/DigesterImpl";
import DigestionState from "digest/DigestionState";
import DigestableSource from "behavior/DigestableSource";
import Notifyable from "interface/ables/Notifyable";
import Logger from "log/Logger";
import { DigestLoopError } from "error/Errors";

const LIMIT: number = 5;

/** Counts passes and notifications; each pass reports one changed mediator until `changingPasses` passes have run. */
class Run {

	public passes: number = 0;

	public notified: number = 0;

	private changingPasses: number;

	constructor(changingPasses: number) {
		this.changingPasses = changingPasses;
	}

	public createState(): DigestionState {
		const pass: number = ++this.passes;
		const mediator: Notifyable = {
			notify: () => {
				this.notified++;
			}
		};

		return {
			add: () => {
				// Intentionally do nothing
			},
			digest: () => (pass <= this.changingPasses ? [mediator] : [])
		} as DigestionState;
	}

}

function createSource(): DigestableSource {
	return {
		getId: () => "0-0-1",
		tell: () => {
			// Intentionally do nothing
		}
	};
}

function createLogger(): Logger {
	const noop = (): void => {
		// Intentionally do nothing
	};

	return new Proxy({}, { get: () => noop }) as Logger;
}

function createDigester(run: Run): DigesterImpl {
	return new DigesterImpl(createLogger(), () => run.createState(), createSource(), "0-0-1", "Looping", LIMIT);
}

describe("DigesterImpl", () => {
	test("a digest with no changes runs one pass and notifies nothing", () => {
		const run: Run = new Run(0);
		createDigester(run).digest();
		expect(run.passes).toBe(1);
		expect(run.notified).toBe(0);
	});

	test("a digest that settles before the limit doesn't throw", () => {
		const run: Run = new Run(2);
		createDigester(run).digest();
		expect(run.passes).toBe(3);
		expect(run.notified).toBe(2);
	});

	test("a digest whose last allowed pass is the first to find nothing doesn't throw", () => {
		const run: Run = new Run(LIMIT - 1);
		expect(() => createDigester(run).digest()).not.toThrow();
		expect(run.passes).toBe(LIMIT);
		expect(run.notified).toBe(LIMIT - 1);
	});

	test("a digest that still finds changes on its last allowed pass throws a DigestLoopError", () => {
		const run: Run = new Run(Number.MAX_SAFE_INTEGER);
		expect(() => createDigester(run).digest()).toThrow(DigestLoopError);
		expect(run.passes).toBe(LIMIT);
		expect(run.notified).toBe(LIMIT);
	});

	test("the error names the component, its id, and the limit", () => {
		let error: Error | null = null;

		try {
			createDigester(new Run(Number.MAX_SAFE_INTEGER)).digest();
		} catch (e) {
			error = e as Error;
		}

		expect(error).not.toBeNull();
		expect(error?.name).toBe("DigestLoopError");
		expect(error?.message).toContain("Looping");
		expect(error?.message).toContain("0-0-1");
		expect(error?.message).toContain(`${LIMIT} passes`);
		expect(error?.message).toContain("kept changing");
	});
});
