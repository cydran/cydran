/*
 * Copyright (c) 2018-2026 The Cydran Team <https://cydran.io/>
 * SPDX-License-Identifier: MIT
 *
 * This file is part of Cydran and is licensed under the MIT License.
 * See the LICENSE file in the package root for details.
 */

import { describe, expect, test } from "@jest/globals";
import { Context } from "context/Context";
import GlobalContextImpl from "context/GlobalContextImpl";
import LoggerImpl from "log/LoggerImpl";
import { Appender } from "log/appender/Appender";
import { LogArgument } from "CydranTypes";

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
			"cydran.logging.zeta.allowSupressDefaultAppender": true,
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
			"cydran.logging.eta.allowSupressDefaultAppender": true
		});
		context.registerConstant("recordingAppender", appender);
		const specimen: LoggerImpl = createLogger(context, "eta");

		specimen.error("before");
		context.getProperties().set("cydran.logging.eta.appenders", "recordingAppender");
		specimen.error("after");

		expect(appender.messages).toEqual(["error eta after"]);
	});
});
