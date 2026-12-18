/*
 * Copyright (c) 2018-2026 The Cydran Team <https://cydran.io/>
 * SPDX-License-Identifier: MIT
 *
 * This file is part of Cydran and is licensed under the MIT License.
 * See the LICENSE file in the package root for details.
 */

import { Appender, Component, Context, LogArgument, Logger, Stage, argumentsBuilder, create } from "@cydran/cydran";
import { afterEach, beforeEach, describe, expect, jest, test } from "@jest/globals";

class MemoryAppender implements Appender {

	public lines: string[] = [];

	public errors: { error: Error | null | undefined; moreArgs: LogArgument[] | undefined }[] = [];

	public getId(): string {
		return "memoryAppender";
	}

	public getAlias(): string {
		return "memory";
	}

	public trace(label: string, message: string): void {
		this.lines.push(`TRACE ${label} ${message}`);
	}

	public debug(label: string, message: string): void {
		this.lines.push(`DEBUG ${label} ${message}`);
	}

	public info(label: string, message: string): void {
		this.lines.push(`INFO ${label} ${message}`);
	}

	public warn(label: string, message: string, error?: Error, moreArgs?: LogArgument[]): void {
		this.lines.push(
			`WARN ${label} ${message}` + (moreArgs !== undefined && moreArgs.length > 0 ? " " + JSON.stringify(moreArgs) : "")
		);
	}

	public error(label: string, message: string, error?: Error, moreArgs?: LogArgument[]): void {
		this.lines.push(`ERROR ${label} ${message}`);
		this.errors.push({ error, moreArgs });
	}

	public fatal(label: string, message: string): void {
		this.lines.push(`FATAL ${label} ${message}`);
	}

}

class Service {

	private logger: Logger;

	constructor(logger: Logger) {
		this.logger = logger;
	}

	public run(): void {
		this.logger.debug("debug message");
		this.logger.warn("warn message", { id: 7 });
	}

	public fail(error: Error): void {
		this.logger.error("payment failed", error);
	}

}

class Page extends Component {

	constructor() {
		super("<p>page</p>");
	}

	public run(): void {
		this.$c().getLogger().info("from the page");
	}

}

describe("Logging to an app's own appender", () => {
	let stage: Stage = null as unknown as Stage;

	let appender: MemoryAppender = null as unknown as MemoryAppender;

	let page: Page = null as unknown as Page;

	beforeEach(() => {
		document.body.innerHTML = "<div></div>";
		jest.spyOn(console, "log").mockImplementation(() => undefined);
		jest.spyOn(console, "info").mockImplementation(() => undefined);
		jest.spyOn(console, "warn").mockImplementation(() => undefined);
		jest.spyOn(console, "error").mockImplementation(() => undefined);
		appender = new MemoryAppender();
		page = new Page();
	});

	afterEach(() => {
		stage.$release();
		jest.restoreAllMocks();
	});

	function start(properties: Record<string, string>): void {
		stage = create("body", properties, (context: Context) => {
			context.registerConstant("memoryAppender", appender);
			context.registerSingleton("service", Service, argumentsBuilder().withLogger("service", "Service").build());
		});
		stage.addInitializer({}, (s: Stage) => s.setComponent(page));
		stage.start();
	}

	test("an appender listed in cydran.logging.appenders receives messages at or above the level", () => {
		start({
			"cydran.logging.level": "warn",
			"cydran.logging.appenders": "memoryAppender"
		});
		stage.getContext().getObject<Service>("service").run();
		expect(appender.lines).toEqual(['WARN Service warn message [{"id":7}]']);
	});

	test("a level for one logger key overrides the general level", () => {
		start({
			"cydran.logging.level": "warn",
			"cydran.logging.service.level": "debug",
			"cydran.logging.appenders": "memoryAppender"
		});
		stage.getContext().getObject<Service>("service").run();
		expect(appender.lines).toEqual(["DEBUG Service debug message", 'WARN Service warn message [{"id":7}]']);
	});

	test("a component's logger writes to the same appenders", () => {
		start({
			"cydran.logging.level": "info",
			"cydran.logging.appenders": "memoryAppender"
		});
		appender.lines = [];
		page.run();
		expect(appender.lines.filter((line: string) => line.endsWith("from the page")).length).toBe(1);
	});

	test("an Error given as the last value reaches the appender as its error argument", () => {
		start({
			"cydran.logging.level": "warn",
			"cydran.logging.appenders": "memoryAppender"
		});
		const err: Error = new Error("card declined");
		stage.getContext().getObject<Service>("service").fail(err);
		expect(appender.lines).toEqual(["ERROR Service payment failed"]);
		expect(appender.errors.length).toBe(1);
		expect(appender.errors[0].error).toBe(err);
		expect(appender.errors[0].moreArgs).toEqual([]);
	});
});
