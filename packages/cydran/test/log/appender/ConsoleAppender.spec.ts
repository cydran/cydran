/*
 * Copyright (c) 2018-2026 The Cydran Team <https://cydran.io/>
 * SPDX-License-Identifier: MIT
 *
 * This file is part of Cydran and is licensed under the MIT License.
 * See the LICENSE file in the package root for details.
 */

import { test, expect, beforeAll, describe, jest } from "@jest/globals";
import ConsoleAppender from "log/appender/ConsoleAppender";

let specimen: ConsoleAppender = null;

describe("ConsoleAppender", () => {
	beforeAll(() => {
		specimen = new ConsoleAppender("id");
	});

	test("ConsoleAppender is not null", () => {
		expect(specimen).not.toBeNull();
	});

	test("an error is printed after the message", () => {
		const wkConsole = { log: jest.fn() };
		const appender: ConsoleAppender = new ConsoleAppender("id", "level", wkConsole as unknown as Console);
		const err: Error = new Error("card declined");
		appender.error("label", "payment failed", err, []);

		expect(wkConsole.log).toHaveBeenCalledTimes(1);
		const printed: unknown[] = wkConsole.log.mock.calls[0];
		expect(printed[3]).toEqual("payment failed");
		expect(printed[4]).toBe(err);
		expect(printed.length).toEqual(5);
	});

	test("an error is printed after the further values", () => {
		const wkConsole = { log: jest.fn() };
		const appender: ConsoleAppender = new ConsoleAppender("id", "level", wkConsole as unknown as Console);
		const err: Error = new Error("card declined");
		appender.warn("label", "order failed", err, [7]);

		const printed: unknown[] = wkConsole.log.mock.calls[0];
		expect(printed[3]).toEqual("order failed");
		expect(printed[4]).toEqual([7]);
		expect(printed[5]).toBe(err);
	});
});
