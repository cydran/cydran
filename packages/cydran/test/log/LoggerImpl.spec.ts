/*
 * Copyright (c) 2018-2026 The Cydran Team <https://cydran.io/>
 * SPDX-License-Identifier: MIT
 *
 * This file is part of Cydran and is licensed under the MIT License.
 * See the LICENSE file in the package root for details.
 */

import { describe, expect, jest, test } from "@jest/globals";
import { Context } from "context/Context";
import GlobalContextImpl from "context/GlobalContextImpl";
import LoggerImpl from "log/LoggerImpl";
import { Appender } from "log/appender/Appender";
import { LogArgument } from "CydranTypes";
import { DEFAULT_PROPERTIES_VALUES, PropertyKeys } from "CydranConstants";

class RecordingAppender implements Appender {

	public messages: string[] = [];

	public getId(): string {
		return "recordingAppender";
	}

	public getAlias(): string {
		return "recording";
	}

	public trace(label: string, message: string): void {
		this.record("trace", label, message);
	}

	public debug(label: string, message: string): void {
		this.record("debug", label, message);
	}

	public info(label: string, message: string): void {
		this.record("info", label, message);
	}

	public warn(label: string, message: string): void {
		this.record("warn", label, message);
	}

	public error(label: string, message: string, error?: Error, moreArgs?: LogArgument[]): void {
		this.record("error", label, message);
	}

	public fatal(label: string, message: string, error?: Error, moreArgs?: LogArgument[]): void {
		this.record("fatal", label, message);
	}

	private record(level: string, label: string, message: string): void {
		this.messages.push(level + " " + label + " " + message);
	}

}

function createRoot(properties: Record<string, unknown>): Context {
	const context: Context = new GlobalContextImpl().createChild();
	context.getProperties().load(properties);

	return context;
}

function createLogger(context: Context, key: string, label?: string): LoggerImpl {
	return context.getObject("logger", key, label);
}

describe("LoggerImpl", () => {
	test("takes its starting level from a key-specific property", () => {
		const context: Context = createRoot({ "cydran.logging.level": "error", "cydran.logging.alpha.level": "warn" });

		expect(createLogger(context, "alpha").getLevel()).toEqual("WARN");
	});

	test("falls back to cydran.logging.level when no key-specific level is set", () => {
		const context: Context = createRoot({ "cydran.logging.level": "error" });

		expect(createLogger(context, "beta").getLevel()).toEqual("ERROR");
	});

	test("switches level when the key-specific property changes later", () => {
		const context: Context = createRoot({ "cydran.logging.level": "error" });
		const specimen: LoggerImpl = createLogger(context, "gamma");

		context.getProperties().set("cydran.logging.gamma.level", "trace");

		expect(specimen.getLevel()).toEqual("TRACE");
		expect(specimen.isTrace()).toBe(true);
	});

	test("switches level when the fallback property changes later", () => {
		const context: Context = createRoot({ "cydran.logging.level": "error" });
		const specimen: LoggerImpl = createLogger(context, "gamma");

		context.getProperties().set("cydran.logging.level", "info");

		expect(specimen.getLevel()).toEqual("INFO");
	});

	test("in a child context, uses keys qualified with the context name", () => {
		const root: Context = createRoot({ "cydran.logging.level": "error", "cydran.logging.child.delta.level": "fatal" });
		const child: Context = root.addChild("child");

		expect(createLogger(child, "delta").getLevel()).toEqual("FATAL");
		expect(createLogger(root, "delta").getLevel()).toEqual("ERROR");
	});

	test("keeps the key, and uses the key as label when none is given", () => {
		const context: Context = createRoot({ "cydran.logging.level": "error" });

		expect(createLogger(context, "epsilon", "Epsilon").getLabel()).toEqual("Epsilon");
		expect(createLogger(context, "epsilon").getKey()).toEqual("epsilon");
		expect(createLogger(context, "epsilon").getLabel()).toEqual("epsilon");
	});

	test("writes to the appenders named in its appenders property", () => {
		const appender: RecordingAppender = new RecordingAppender();
		const context: Context = createRoot({
			"cydran.logging.level": "error",
			"cydran.logging.zeta.allow-suppress-default-appender": true,
			"cydran.logging.zeta.appenders": "recordingAppender"
		});
		context.registerConstant("recordingAppender", appender);
		const specimen: LoggerImpl = createLogger(context, "zeta", "Zeta");

		specimen.error("first");
		specimen.info("not written");

		expect(appender.messages).toEqual(["error Zeta first"]);
	});

	test("switches appenders when its appenders property changes later", () => {
		const appender: RecordingAppender = new RecordingAppender();
		const context: Context = createRoot({
			"cydran.logging.level": "error",
			"cydran.logging.eta.allow-suppress-default-appender": true
		});
		context.registerConstant("recordingAppender", appender);
		const specimen: LoggerImpl = createLogger(context, "eta");

		specimen.error("before");
		context.getProperties().set("cydran.logging.eta.appenders", "recordingAppender");
		specimen.error("after");

		expect(appender.messages).toEqual(["error eta after"]);
	});
	test("leaves out the console appender when allow-suppress-default-appender is true", () => {
		const appender: RecordingAppender = new RecordingAppender();
		const context: Context = createRoot({
			"cydran.logging.level": "error",
			"cydran.logging.allow-suppress-default-appender": true,
			"cydran.logging.theta.appenders": "recordingAppender"
		});
		context.registerConstant("recordingAppender", appender);
		const consoleLog = jest.spyOn(console, "log").mockImplementation(() => undefined);

		try {
			createLogger(context, "theta").error("suppressed");

			expect(appender.messages).toEqual(["error theta suppressed"]);
			expect(consoleLog).not.toHaveBeenCalled();
		} finally {
			consoleLog.mockRestore();
		}
	});

	test("keeps the console appender when only the old allowSupressDefaultAppender name is set", () => {
		const appender: RecordingAppender = new RecordingAppender();
		const context: Context = createRoot({
			"cydran.logging.level": "error",
			"cydran.logging.allowSupressDefaultAppender": true,
			"cydran.logging.iota.appenders": "recordingAppender"
		});
		context.registerConstant("recordingAppender", appender);
		const consoleLog = jest.spyOn(console, "log").mockImplementation(() => undefined);

		try {
			createLogger(context, "iota").error("not suppressed");

			expect(appender.messages).toEqual(["error iota not suppressed"]);
			expect(consoleLog).toHaveBeenCalled();
		} finally {
			consoleLog.mockRestore();
		}
	});
});

describe("Logging property keys", () => {
	test("name the suppression setting allow-suppress-default-appender", () => {
		expect(PropertyKeys.CYDRAN_LOG_ALLOW_SUPPRESS_DEFAULT_APPENDER).toEqual("cydran.logging.allow-suppress-default-appender");
		expect(DEFAULT_PROPERTIES_VALUES["cydran.logging.allow-suppress-default-appender"]).toBe(false);
	});

	test("hold the preamble order default under cydran.logging.preamble.order", () => {
		expect(PropertyKeys.CYDRAN_LOG_PREAMBLE_ORDER).toEqual("cydran.logging.preamble.order");
		expect(DEFAULT_PROPERTIES_VALUES["cydran.logging.preamble.order"]).toEqual("time:level:name");
		expect(DEFAULT_PROPERTIES_VALUES).not.toHaveProperty(["cydran.logging.pramble.order"]);
	});
});
