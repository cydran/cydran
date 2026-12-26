/*
 * Copyright (c) 2018-2026 The Cydran Team <https://cydran.io/>
 * SPDX-License-Identifier: MIT
 *
 * This file is part of Cydran and is licensed under the MIT License.
 * See the LICENSE file in the package root for details.
 */

import { Component } from "@cydran/cydran";
import { Harness } from "@cydran/testsupport";
import { afterEach, describe, expect, jest, test } from "@jest/globals";
import LoggingSegmentDigester from "../digestion/LoggingSegmentDigester";

/** A component whose onMount() changes the field its template shows. */
class Clock extends Component {

	public state: string = "constructed";

	constructor() {
		super('<p class="clock">{{m().state}}</p>');
	}

	public onMount(): void {
		this.state = "mounted";
	}

}

/** A component that inherits Clock's onMount() without defining its own. */
class InheritingClock extends Clock {}

class RegionHost extends Component {

	constructor() {
		super('<div><c-region name="slot"></c-region></div>');
	}

}

class PathHost extends Component {

	constructor() {
		super('<div><c-region path="clock"></c-region></div>');
	}

}

class SeriesHost extends Component {

	constructor() {
		super('<div><c-series name="list"></c-series></div>');
	}

}

class AttributeListHost extends Component {

	public items: { id: string }[] = [{ id: "1" }, { id: "2" }];

	constructor() {
		super('<div><ul c-each="m().items"><template c-type="item" c-component="clock"></template></ul></div>');
	}

}

class ElementListHost extends Component {

	public items: { id: string }[] = [{ id: "1" }, { id: "2" }];

	constructor() {
		super('<div><c-each items="m().items"><template c-type="item" c-component="clock"></template></c-each></div>');
	}

}

class InlineListHost extends Component {

	public items: { id: string; title: string }[] = [
		{ id: "1", title: "Alpha" },
		{ id: "2", title: "Beta" }
	];

	constructor() {
		super('<div><ul c-each="m().items"><template c-type="item"><li>{{v().title}}</li></template></ul></div>');
	}

}

/** Registers a watch in onMount() and then changes the watched value. */
class WatchInOnMount extends Component {

	public count: number = 0;

	public calls: number[][] = [];

	constructor() {
		super("<p>{{m().count}}</p>");
	}

	public onMount(): void {
		this.$c().onExpressionValueChange("m().count").invoke("onCount");
		this.count = 1;
	}

	public onCount(previous: number, current: number): void {
		this.calls.push([previous, current]);
	}

}

/** Registers a watch in the constructor; onMount() changes the watched value. */
class WatchInConstructor extends Component {

	public count: number = 0;

	public calls: number[][] = [];

	constructor() {
		super("<p>{{m().count}}</p>");
		this.$c().onExpressionValueChange("m().count").invoke("onCount");
	}

	public onMount(): void {
		this.count = 1;
	}

	public onCount(previous: number, current: number): void {
		this.calls.push([previous, current]);
	}

}

function clockTexts<C extends Component>(harness: Harness<C>): string[] {
	return Array.from(harness.getDocument().querySelectorAll("p.clock")).map((el: Element) => el.textContent);
}

describe("Component / a digest follows onMount()", () => {
	afterEach(() => {
		jest.useRealTimers();
	});

	test("the stage's component shows what its onMount() set", () => {
		const harness: Harness<Clock> = new Harness<Clock>(() => new Clock()).start();

		expect(clockTexts(harness)).toEqual(["mounted"]);
	});

	test("a component placed through a region path shows what its onMount() set", () => {
		const harness: Harness<PathHost> = new Harness<PathHost>(() => new PathHost());
		harness.registerPrototype("clock", Clock);
		harness.start();

		expect(clockTexts(harness)).toEqual(["mounted"]);
	});

	test("a component placed with regions().set() shows what its onMount() set", () => {
		const harness: Harness<RegionHost> = new Harness<RegionHost>(() => new RegionHost()).start();
		harness.getComponent().$c().regions().set("slot", new Clock());

		expect(clockTexts(harness)).toEqual(["mounted"]);
	});

	test("a component inserted into a series shows what its onMount() set", () => {
		const harness: Harness<SeriesHost> = new Harness<SeriesHost>(() => new SeriesHost()).start();
		harness.getComponent().$c().forSeries("list").insertLast(new Clock());

		expect(clockTexts(harness)).toEqual(["mounted"]);
	});

	test("c-component items of a c-each attribute show what their onMount() set", () => {
		const harness: Harness<AttributeListHost> = new Harness<AttributeListHost>(() => new AttributeListHost());
		harness.registerPrototype("clock", Clock);
		harness.start();

		expect(clockTexts(harness)).toEqual(["mounted", "mounted"]);
	});

	test("c-component items of a <c-each> element show what their onMount() set", () => {
		const harness: Harness<ElementListHost> = new Harness<ElementListHost>(() => new ElementListHost());
		harness.registerPrototype("clock", Clock);
		harness.start();

		expect(clockTexts(harness)).toEqual(["mounted", "mounted"]);
	});

	test("a component placed from a timer shows what its onMount() set", () => {
		jest.useFakeTimers();
		const harness: Harness<RegionHost> = new Harness<RegionHost>(() => new RegionHost()).start();
		const host: RegionHost = harness.getComponent();
		setTimeout(() => host.$c().regions().set("slot", new Clock()), 100);
		jest.advanceTimersByTime(100);

		expect(clockTexts(harness)).toEqual(["mounted"]);
	});

	test("an onMount() inherited from a base class is followed by a digest", () => {
		const harness: Harness<InheritingClock> = new Harness<InheritingClock>(() => new InheritingClock()).start();

		expect(clockTexts(harness)).toEqual(["mounted"]);
	});

	test("a watch registered in onMount() is called once, by the digest after it", () => {
		const harness: Harness<WatchInOnMount> = new Harness<WatchInOnMount>(() => new WatchInOnMount()).start();

		expect(harness.getComponent().calls).toEqual([[0, 1]]);
	});

	test("a watch registered in the constructor is called by the digest after onMount()", () => {
		const harness: Harness<WatchInConstructor> = new Harness<WatchInConstructor>(() => new WatchInConstructor()).start();

		expect(harness.getComponent().calls).toEqual([[0, 1]]);
	});

	test("components that keep the default onMount() aren't digested at mount", () => {
		const harness: Harness<InlineListHost> = new Harness<InlineListHost>(() => new InlineListHost());
		harness.registerSingletonGlobally("cydranSegmentDigester", LoggingSegmentDigester);
		harness.start();
		const segmentDigester: LoggingSegmentDigester = harness.getContext().getObject("cydranSegmentDigester");

		expect(Array.from(harness.getDocument().querySelectorAll("li")).map((el: Element) => el.textContent)).toEqual([
			"Alpha",
			"Beta"
		]);
		expect(segmentDigester.getEvents()).toEqual([]);
	});
});
