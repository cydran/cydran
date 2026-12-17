/*
 * Copyright (c) 2018-2026 The Cydran Team <https://cydran.io/>
 * SPDX-License-Identifier: MIT
 *
 * This file is part of Cydran and is licensed under the MIT License.
 * See the LICENSE file in the package root for details.
 */

import { beforeEach, describe, expect, test } from "@jest/globals";
import { LogArgument } from "CydranTypes";
import { Appender } from "log/appender/Appender";
import TraceLevelStrategyImpl from "log/strategy/TraceLevelStrategyImpl";

interface Entry {

	level: string;

	message: string;

	moreArgs: LogArgument[];

}

class RecordingAppender implements Appender {

	public entries: Entry[] = [];

	public getId(): string {
		return "recording";
	}

	public getAlias(): string {
		return "recording";
	}

	public trace(label: string, message: string, error?: Error, moreArgs?: LogArgument[]): void {
		this.record("trace", message, moreArgs);
	}

	public debug(label: string, message: string, error?: Error, moreArgs?: LogArgument[]): void {
		this.record("debug", message, moreArgs);
	}

	public info(label: string, message: string, error?: Error, moreArgs?: LogArgument[]): void {
		this.record("info", message, moreArgs);
	}

	public warn(label: string, message: string, error?: Error, moreArgs?: LogArgument[]): void {
		this.record("warn", message, moreArgs);
	}

	public error(label: string, message: string, error?: Error, moreArgs?: LogArgument[]): void {
		this.record("error", message, moreArgs);
	}

	public fatal(label: string, message: string, error?: Error, moreArgs?: LogArgument[]): void {
		this.record("fatal", message, moreArgs);
	}

	private record(level: string, message: string, moreArgs?: LogArgument[]): void {
		this.entries.push({ level, message, moreArgs: moreArgs ?? [] });
	}

}

type Direct = "trace" | "debug" | "info" | "warn" | "error" | "fatal";

type Lazy = "ifTrace" | "ifDebug" | "ifInfo" | "ifWarn" | "ifError" | "ifFatal";

const DIRECT: Direct[] = ["trace", "debug", "info", "warn", "error", "fatal"];

const LAZY: Lazy[] = ["ifTrace", "ifDebug", "ifInfo", "ifWarn", "ifError", "ifFatal"];

describe("AbstractLevelStrategy", () => {
	let specimen: TraceLevelStrategyImpl;
	let appender: RecordingAppender;

	const messageFor: (...values: LogArgument[]) => string = (...values: LogArgument[]) => {
		specimen.info("label", [appender], "value {0}", values);

		return appender.entries[appender.entries.length - 1].message;
	};

	beforeEach(() => {
		specimen = new TraceLevelStrategyImpl();
		appender = new RecordingAppender();
	});

	describe("undefined among the values", () => {
		test.each(DIRECT)("%s logs it as undefined", (method: Direct) => {
			expect(() => specimen[method]("label", [appender], "total {0}", [undefined])).not.toThrow();
			expect(appender.entries).toEqual([{ level: method, message: "total undefined", moreArgs: [undefined] }]);
		});

		test.each(LAZY)("%s logs it as undefined", (method: Lazy) => {
			expect(() => specimen[method]("label", [appender], () => "total {0}", [undefined])).not.toThrow();
			expect(appender.entries.length).toEqual(1);
			expect(appender.entries[0].message).toEqual("total undefined");
		});
	});

	describe("objects JSON can't convert", () => {
		test("an object with a cycle", () => {
			const cyclic: { self?: unknown } = {};
			cyclic.self = cyclic;

			expect(messageFor(cyclic)).toEqual("value [object Object]");
		});

		test("an object holding a BigInt", () => {
			expect(messageFor({ count: BigInt(1) })).toEqual("value [object Object]");
		});

		test("an object whose toJSON throws", () => {
			const value: object = {
				toJSON: () => {
					throw new Error("no JSON");
				},
				toString: () => "custom text"
			};

			expect(messageFor(value)).toEqual("value custom text");
		});

		test("an object whose getter throws", () => {
			const value: object = {
				get broken(): string {
					throw new Error("no value");
				}
			};

			expect(messageFor(value)).toEqual("value [object Object]");
		});

		test("an object without a prototype that has a cycle", () => {
			const value: { self?: unknown } = Object.create(null);
			value.self = value;

			expect(messageFor(value)).toEqual("value [object Object]");
		});

		test("an object whose toJSON returns undefined", () => {
			expect(messageFor({ toJSON: (): undefined => undefined })).toEqual("value [object Object]");
		});
	});

	describe("values that already logged", () => {
		test("an object logs as its JSON", () => {
			specimen.info("label", [appender], "{0} {1}", [{ a: 1 }, 2]);

			expect(appender.entries[0].message).toEqual('{"a":1} 2');
		});

		test("null logs as null", () => {
			expect(messageFor(null)).toEqual("value null");
		});

		test("a symbol logs as its string form", () => {
			expect(messageFor(Symbol("s"))).toEqual("value Symbol(s)");
		});

		test("a BigInt logs as its digits", () => {
			expect(messageFor(BigInt(12))).toEqual("value 12");
		});

		test("an object without a prototype logs as its JSON", () => {
			const value: { a?: number } = Object.create(null);
			value.a = 1;

			expect(messageFor(value)).toEqual('value {"a":1}');
		});

		test("the appenders still get the original values", () => {
			const original: object = { a: 1 };
			specimen.warn("label", [appender], "{0} {1}", [original, undefined]);

			expect(appender.entries[0].moreArgs[0]).toBe(original);
			expect(appender.entries[0].moreArgs[1]).toBeUndefined();
			expect(appender.entries[0].moreArgs.length).toEqual(2);
		});
	});
});
