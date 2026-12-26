/*
 * Copyright (c) 2018-2026 The Cydran Team <https://cydran.io/>
 * SPDX-License-Identifier: MIT
 *
 * This file is part of Cydran and is licensed under the MIT License.
 * See the LICENSE file in the package root for details.
 */

import { Appender, Component, Context, Logger, LogArgument, Stage, create } from "@cydran/cydran";
import { afterEach, describe, expect, test } from "@jest/globals";

class RecordingAppender implements Appender {

	public labels: string[] = [];

	public getId(): string {
		return "recordingAppender";
	}

	public getAlias(): string {
		return "recording";
	}

	public trace(label: string): void {
		this.labels.push(label);
	}

	public debug(label: string): void {
		this.labels.push(label);
	}

	public info(label: string): void {
		this.labels.push(label);
	}

	public warn(label: string): void {
		this.labels.push(label);
	}

	// eslint-disable-next-line @typescript-eslint/no-unused-vars
	public error(label: string, message: string, error?: Error, moreArgs?: LogArgument[]): void {
		this.labels.push(label);
	}

	// eslint-disable-next-line @typescript-eslint/no-unused-vars
	public fatal(label: string, message: string, error?: Error, moreArgs?: LogArgument[]): void {
		this.labels.push(label);
	}

}

class Item extends Component {

	public value: string = "x";

	constructor() {
		super("<p>{{m().value}}</p>");
	}

	public logger(): Logger {
		return this.$c().getLogger();
	}

}

describe("Framework loggers read the properties of their context", () => {
	let stage: Stage;

	afterEach(() => {
		stage.$release();
	});

	function start(properties: Record<string, unknown>, capability?: (context: Context) => void): Stage {
		document.body.innerHTML = "<div id='app'></div>";
		const result: Stage = create("#app", properties, capability);
		result.start();

		return result;
	}

	test("the app's properties reach a component's logger and its mediators' loggers", () => {
		const appender: RecordingAppender = new RecordingAppender();
		stage = start(
			{
				"cydran.logging.level": "trace",
				"cydran.logging.appenders": "recordingAppender",
				"cydran.logging.allow-suppress-default-appender": true
			},
			(context: Context) => context.registerConstant("recordingAppender", appender)
		);
		const item: Item = new Item();
		stage.setComponent(item);
		item.value = "y";
		item.$c().sync();

		expect(item.logger().isTrace()).toBe(true);
		expect(appender.labels.some((label: string) => label.startsWith("Mediator: m().value"))).toBe(true);
	});

	test("a context-wide level applies to the components in that context", () => {
		stage = start({ "cydran.logging.level": "error", "cydran.logging.admin.level": "warn" });
		const admin: Context = stage.getContext().addChild("admin");
		admin.registerPrototype("item", Item);
		stage.getContext().registerPrototype("item", Item);
		const inAdmin: Item = admin.getObject("item");
		const inRoot: Item = stage.getContext().getObject("item");

		expect(inAdmin.logger().isWarn()).toBe(true);
		expect(inAdmin.logger().isInfo()).toBe(false);
		expect(inRoot.logger().isWarn()).toBe(false);
		expect(inRoot.logger().isError()).toBe(true);
	});

	test("one component's level can be changed at runtime by its context-qualified key", () => {
		stage = start({ "cydran.logging.level": "error" });
		const admin: Context = stage.getContext().addChild("admin");
		admin.registerPrototype("item", Item);
		const first: Item = admin.getObject("item");
		const second: Item = admin.getObject("item");

		expect(first.logger().getKey()).toEqual("component-" + first.$c().getId());
		expect(first.logger().isTrace()).toBe(false);

		stage.getContext().getProperties().set(`cydran.logging.admin.component-${first.$c().getId()}.level`, "trace");

		expect(first.logger().isTrace()).toBe(true);
		expect(second.logger().isTrace()).toBe(false);
		expect(second.logger().isError()).toBe(true);
	});
});
