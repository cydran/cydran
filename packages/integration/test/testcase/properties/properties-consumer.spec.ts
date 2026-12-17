/*
 * Copyright (c) 2018-2026 The Cydran Team <https://cydran.io/>
 * SPDX-License-Identifier: MIT
 *
 * This file is part of Cydran and is licensed under the MIT License.
 * See the LICENSE file in the package root for details.
 */

import { Component, Context, MutableProperties, PropertyKeys, PropertyValue, Stage, create } from "@cydran/cydran";
import { afterEach, beforeEach, describe, expect, test } from "@jest/globals";

class Reader extends Component {

	constructor() {
		super("<p>reader</p>");
	}

}

class Watcher {

	public seen: PropertyValue[][] = [];

	public onTitle(value: PropertyValue): void {
		this.seen.push(["title", value]);
	}

	public onAnyChange(key: string, value: PropertyValue): void {
		this.seen.push(["any", key, value]);
	}

	public onColor(key: string, value: PropertyValue): void {
		this.seen.push(["color", key, value]);
	}

}

describe("Properties as an app uses them", () => {
	let stage: Stage = null as unknown as Stage;

	let reader: Reader = null as unknown as Reader;

	let properties: MutableProperties = null as unknown as MutableProperties;

	beforeEach(() => {
		document.body.innerHTML = "<div></div>";
		reader = new Reader();
		stage = create(
			"body",
			{
				"cydran.logging.level": "WARN",
				"app.title": "Shop",
				"app.color": "blue",
				"app.cart.badge.color": "red"
			},
			(context: Context) => {
				context.addChild("admin", (admin: Context) => {
					admin.getProperties().set("app.title", "Shop admin");
				});
			}
		);
		stage.addInitializer({}, (s: Stage) => s.setComponent(reader));
		stage.start();
		properties = stage.getContext().getProperties();
	});

	afterEach(() => {
		stage.$release();
	});

	test("values passed to create() are read in components and override the defaults", () => {
		expect(reader.$c().properties().get("app.title")).toBe("Shop");
		expect(properties.get(PropertyKeys.CYDRAN_LOG_LEVEL)).toBe("WARN");
		expect(properties.get(PropertyKeys.CYDRAN_DIGEST_MAX_EVALUATIONS)).toBe(10000);
	});

	test("a child context inherits values and may override them", () => {
		const admin: Context = stage.getContext().getChild("admin");
		expect(admin.getProperties().get("app.title")).toBe("Shop admin");
		expect(admin.getProperties().get("app.color")).toBe("blue");
		expect(properties.get("app.title")).toBe("Shop");
	});

	test("getWithFallback drops middle segments until a value is found", () => {
		expect(properties.getWithFallback("app.cart.badge.color", "app")).toBe("red");
		expect(properties.getWithFallback("app.cart.total.color", "app")).toBe("blue");
	});

	test("observers are called by method name when values change", () => {
		const watcher: Watcher = new Watcher();
		properties.addPropertyObserver("app.title", watcher, "onTitle");
		properties.addObserver(watcher, "onAnyChange");
		properties.addFallbackObserver(watcher, "onColor", "app.footer.color", "app");
		properties.set("app.title", "Store");
		properties.set("app.color", "green");
		properties.set("app.footer.color", "grey");
		expect(watcher.seen).toEqual([
			["title", "Store"],
			["any", "app.title", "Store"],
			["any", "app.color", "green"],
			["color", "app.color", "green"],
			["any", "app.footer.color", "grey"],
			["color", "app.footer.color", "grey"]
		]);
	});
});
