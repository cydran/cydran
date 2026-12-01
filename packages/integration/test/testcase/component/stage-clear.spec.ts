/*
 * Copyright (c) 2018-2026 The Cydran Team <https://cydran.io/>
 * SPDX-License-Identifier: MIT
 *
 * This file is part of Cydran and is licensed under the MIT License.
 * See the LICENSE file in the package root for details.
 */

import { Component, Stage, create } from "@cydran/cydran";
import { afterEach, beforeEach, describe, expect, test } from "@jest/globals";

class App extends Component {

	private unmounts: number;

	private remounts: number;

	constructor() {
		super('<p data-testid="app">app</p>');
		this.unmounts = 0;
		this.remounts = 0;
	}

	public onUnmount(): void {
		this.unmounts++;
	}

	public onRemount(): void {
		this.remounts++;
	}

	public getUnmounts(): number {
		return this.unmounts;
	}

	public getRemounts(): number {
		return this.remounts;
	}

}

function countApps(): number {
	return document.querySelectorAll('[data-testid="app"]').length;
}

describe("Clearing a stage with setComponent(null)", () => {
	let stage: Stage;

	beforeEach(() => {
		document.body.innerHTML = "<div></div>";
		stage = create("body", { "cydran.logging.level": "WARN" });
		stage.start();
	});

	afterEach(() => {
		stage.$release();
	});

	test("removes the component from the stage and unmounts it", () => {
		const app: App = new App();
		stage.setComponent(app);

		expect(countApps()).toEqual(1);

		stage.setComponent(null);

		expect(countApps()).toEqual(0);
		expect(app.getUnmounts()).toEqual(1);
	});

	test("leaves an empty stage empty without an error", () => {
		expect(() => stage.setComponent(null)).not.toThrow();
		expect(countApps()).toEqual(0);
	});

	test("puts the component back when it is set again after a clear", () => {
		const app: App = new App();
		stage.setComponent(app);
		stage.setComponent(null);

		stage.setComponent(app);

		expect(countApps()).toEqual(1);
		expect(app.getRemounts()).toEqual(1);
	});
});
