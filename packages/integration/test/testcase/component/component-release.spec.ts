/*
 * Copyright (c) 2018-2026 The Cydran Team <https://cydran.io/>
 * SPDX-License-Identifier: MIT
 *
 * This file is part of Cydran and is licensed under the MIT License.
 * See the LICENSE file in the package root for details.
 */

import gc from "expose-gc/function";
import { Component, ToContexts, Transmitter, argumentsBuilder } from "@cydran/cydran";
import { describe, expect, test } from "@jest/globals";
import { Harness } from "@cydran/testsupport";

const TIMEOUT: number = 120000;

let items: WeakRef<Item>[] = [];

class Item extends Component {

	constructor() {
		super("<li>{{ v().t }}</li>");
		items.push(new WeakRef(this));
	}

}

class List extends Component {

	public items: { t: string }[] = [];

	constructor() {
		super("<div><ul c-each='m().items'><template c-type='item' c-component='item'></template></ul></div>");
	}

	public replace(generation: number): void {
		this.items = Array.from({ length: 100 }, (_, i) => ({ t: `g${generation}-${i}` }));
		this.$c().sync();
	}

}

class Holder extends Component {

	constructor() {
		super("<div><c-region name='slot'></c-region></div>");
	}

}

class Labelled extends Component {

	public count: number = 1;

	constructor() {
		super("<p>{{ s().label }} {{ m().count }}</p>");
	}

}

class Broadcaster {

	private transmitter: Transmitter;

	constructor(transmitter: Transmitter) {
		this.transmitter = transmitter;
	}

	public ping(): void {
		this.transmitter.send(ToContexts.DESCENDANTS, "release-test", "ping");
	}

}

class Pinger extends Component {

	public received: number = 0;

	constructor() {
		super("<div></div>");
		this.$c().onMessage("ping").forChannel("release-test").invoke("onPing");
	}

	public onPing(): void {
		this.received++;
	}

}

// The objects are released through chains of weak references, which takes more than one collection.
async function collect(): Promise<void> {
	for (let i = 0; i < 5; i++) {
		gc();
		await new Promise((resolve) => setTimeout(resolve, 0));
	}
}

function alive(refs: WeakRef<object>[]): number {
	return refs.filter((ref) => ref.deref() !== undefined).length;
}

function median(values: number[]): number {
	const sorted: number[] = [...values].sort((a, b) => a - b);

	return sorted[Math.floor(sorted.length / 2)];
}

function startList(): Harness<List> {
	const harness: Harness<List> = new Harness<List>(() => new List());
	harness.registerPrototype("item", Item);
	harness.start();

	return harness;
}

describe("Removed components can be garbage-collected", () => {
	test(
		"replaced list items are collected",
		async () => {
			items = [];
			const harness: Harness<List> = startList();
			const list: List = harness.getComponent();

			for (let generation = 0; generation < 10; generation++) {
				list.replace(generation);
			}

			await collect();

			expect(items.length).toBe(1000);
			expect(harness.getDocument().querySelectorAll("li").length).toBe(100);
			expect(alive(items)).toBe(100);
			harness.stop();
		},
		TIMEOUT
	);

	test(
		"a replaced region child is collected",
		async () => {
			const harness: Harness<Holder> = new Harness<Holder>(() => new Holder());
			harness.start();
			const holder: Holder = harness.getComponent();
			const first: WeakRef<Labelled> = (() => {
				const child: Labelled = new Labelled();
				holder.$c().regions().set("slot", child);

				return new WeakRef(child);
			})();

			holder.$c().regions().set("slot", new Labelled());
			await collect();

			expect(first.deref()).toBeUndefined();
			harness.stop();
		},
		TIMEOUT
	);
});

describe("Repeated replacement doesn't slow down", () => {
	test(
		"replacing a list many times",
		async () => {
			const harness: Harness<List> = startList();
			const list: List = harness.getComponent();
			const times: number[] = [];

			for (let generation = 0; generation < 30; generation++) {
				await collect();
				const start: number = performance.now();
				list.replace(generation);
				times.push(performance.now() - start);
			}

			expect(median(times.slice(-5))).toBeLessThanOrEqual(2 * median(times.slice(1, 6)));
			harness.stop();
		},
		TIMEOUT
	);

	test(
		"many harnesses in one test file",
		async () => {
			const times: number[] = [];

			for (let n = 0; n < 60; n++) {
				await collect();
				const start: number = performance.now();
				const harness: Harness<List> = startList();
				harness.getComponent().replace(n);
				times.push(performance.now() - start);
				harness.stop();
			}

			expect(median(times.slice(-5))).toBeLessThanOrEqual(2 * median(times.slice(1, 6)));
		},
		TIMEOUT
	);
});

describe("A removed component that the app keeps still works", () => {
	test(
		"a kept component is placed again",
		async () => {
			const harness: Harness<Holder> = new Harness<Holder>(() => new Holder());
			harness.getStage().getContext().getScope().add("label", "Count");
			harness.start();
			const holder: Holder = harness.getComponent();
			const kept: Labelled = new Labelled();
			holder.$c().regions().set("slot", kept);
			expect(harness.getDocument().querySelector("p").textContent).toBe("Count 1");

			holder.$c().regions().set("slot", null);
			await collect();
			holder.$c().regions().set("slot", kept);
			expect(harness.getDocument().querySelector("p").textContent).toBe("Count 1");

			kept.count = 2;
			kept.$c().sync();
			expect(harness.getDocument().querySelector("p").textContent).toBe("Count 2");
			harness.stop();
		},
		TIMEOUT
	);
});

describe("A released stage leaves the global context", () => {
	test("a message from a global service after release", () => {
		const released: Harness<Pinger> = new Harness<Pinger>(() => new Pinger());
		const running: Harness<Pinger> = new Harness<Pinger>(() => new Pinger());
		running.registerSingletonGlobally("broadcaster", Broadcaster, argumentsBuilder().withTransmitter().build());
		released.start();
		running.start();
		const broadcaster: Broadcaster = running.getComponent().$c().getObject<Broadcaster>("broadcaster");

		broadcaster.ping();
		expect(released.getComponent().received).toBe(1);
		expect(running.getComponent().received).toBe(1);

		released.stop();
		broadcaster.ping();
		expect(released.getComponent().received).toBe(1);
		expect(running.getComponent().received).toBe(2);
		running.stop();
	});
});
