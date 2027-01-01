/*
 * Copyright (c) 2018-2027 The Cydran Team <https://cydran.io/>
 * SPDX-License-Identifier: MIT
 *
 * This file is part of Cydran and is licensed under the MIT License.
 * See the LICENSE file in the package root for details.
 */

import { Component, Context, Stage, create } from "@cydran/cydran";
import { afterEach, beforeEach, describe, expect, jest, test } from "@jest/globals";

const QUIET = { "cydran.logging.level": "WARN" };

class Ticker extends Component {

	public ticks: number = 0;

	constructor() {
		super('<p data-testid="ticks">{{m().ticks}}</p>');
		this.$c().onInterval(100).invoke("tick");
	}

	public tick(): void {
		this.ticks++;
	}

}

class Banner extends Component {

	constructor(text: string) {
		super(`<header>${text}</header>`);
	}

}

class Main extends Component {

	constructor() {
		super("<main>main</main>");
	}

}

class Scoped extends Component {

	constructor() {
		super('<p data-testid="scoped">{{s().exclaim("hi")}} {{s().site}}</p>');
	}

}

class Host extends Component {

	constructor() {
		super('<div><c-region path="greeting"></c-region><c-region name="named" path="greeting"></c-region></div>');
	}

}

const leaves: Leaf[] = [];

class Leaf extends Component {

	public context: Context = null as unknown as Context;

	public service: string = "";

	constructor() {
		super("<p>leaf</p>");
		leaves.push(this);
	}

	public onMount(): void {
		this.context = this.$c().getContext();
		this.service = this.$c().getObject("service");
	}

}

class Holder extends Component {

	constructor() {
		super('<div><c-region name="region"></c-region><c-series name="series"></c-series></div>');
	}

	public onMount(): void {
		this.$c().regions().set("region", new Leaf());
		this.$c().forSeries("series").insertLast(new Leaf());
	}

}

class Outer extends Component {

	constructor() {
		super('<div><c-region name="leaf"></c-region><c-region name="feature"></c-region></div>');
	}

	public onMount(): void {
		this.$c().regions().set("leaf", new Leaf());
		const feature: Context = this.$c().getContext().getChild("feature") as Context;
		this.$c().regions().set("feature", feature.getObject("holder"));
	}

}

function text(): string {
	return document.body.textContent.replace(/\s+/g, " ").trim();
}

describe("Stage, intervals, scope, implicit components, and component contexts", () => {
	let stage: Stage = null as unknown as Stage;

	beforeEach(() => {
		document.body.innerHTML = "<div></div>";
	});

	afterEach(() => {
		stage.$release();
		jest.useRealTimers();
	});

	test("onInterval runs while mounted, pauses while unmounted, and updates the view", () => {
		jest.useFakeTimers();
		stage = create("body", QUIET);
		stage.start();
		const ticker: Ticker = new Ticker();
		stage.setComponent(ticker);
		jest.advanceTimersByTime(350);
		expect(ticker.ticks).toBe(3);
		expect(text()).toBe("3");
		stage.setComponent(null);
		jest.advanceTimersByTime(300);
		expect(ticker.ticks).toBe(3);
		stage.setComponent(ticker);
		jest.advanceTimersByTime(200);
		expect(ticker.ticks).toBe(5);
		expect(text()).toBe("5");
	});

	test("before() and after() render components around the stage component", () => {
		stage = create("body", QUIET);
		stage.addInitializer({}, (s: Stage) => {
			s.before().insertLast(new Banner("top"));
			s.setComponent(new Main());
			s.after().insertLast(new Banner("bottom"));
		});
		stage.start();
		const tags: string[] = Array.from(document.querySelectorAll("header, main")).map((el: Element) => el.textContent);
		expect(tags).toEqual(["top", "main", "bottom"]);
	});

	test("scope items added to the root context are reachable through s()", () => {
		stage = create("body", QUIET, (context: Context) => {
			context
				.getScope()
				.add("exclaim", (value: string) => value + "!")
				.add("site", "Cydran");
		});
		stage.addInitializer({}, (s: Stage) => s.setComponent(new Scoped()));
		stage.start();
		expect(text()).toBe("hi! Cydran");
	});

	test("registerImplicit registers a template that a region path renders", () => {
		stage = create("body", QUIET, (context: Context) => {
			context.registerImplicit("greeting", '<p class="greeting">Hello</p>');
			context.registerPrototype("host", Host);
		});
		stage.addInitializer({}, (s: Stage) => s.setComponentByObjectId("host"));
		stage.start();
		expect(document.querySelectorAll("p.greeting").length).toBe(2);
	});

	test("a component created with new takes the context of whatever holds it", () => {
		leaves.length = 0;
		stage = create("body", QUIET, (context: Context) => {
			context.registerConstant("service", "root");
			context.addChild("feature", (feature: Context) => {
				feature.registerConstant("service", "feature");
				feature.registerPrototype("holder", Holder);
			});
		});
		stage.addInitializer({}, (s: Stage) => s.setComponent(new Outer()));
		stage.start();
		const root: Context = stage.getContext();
		const feature: Context = root.getChild("feature") as Context;
		expect(leaves.map((leaf: Leaf) => leaf.service)).toEqual(["root", "feature", "feature"]);
		expect(leaves[0].context).toBe(root);
		expect(leaves[1].context).toBe(feature);
		expect(leaves[2].context).toBe(feature);
	});
});
