/*
 * Copyright (c) 2018-2026 The Cydran Team <https://cydran.io/>
 * SPDX-License-Identifier: MIT
 *
 * This file is part of Cydran and is licensed under the MIT License.
 * See the LICENSE file in the package root for details.
 */

import { Component, Receiver, ToContexts, Transmitter, argumentsBuilder } from "@cydran/cydran";
import { afterEach, beforeEach, describe, expect, test } from "@jest/globals";
import { Harness } from "@cydran/testsupport";
import gc from "expose-gc/function";

interface Added {

	quantity: number;

}

class CartTotals {

	private receiver: Receiver;

	private total: number;

	private callers: unknown[];

	constructor(receiver: Receiver) {
		this.receiver = receiver;
		this.total = 0;
		this.callers = [];
		this.receiver.on("added").forChannel("cart").invoke("onAdded");
	}

	public onAdded(payload: Added): void {
		this.total += payload.quantity;
		this.callers.push(this);
	}

	public getTotal(): number {
		return this.total;
	}

	public getCallers(): unknown[] {
		return this.callers;
	}

}

class LateTotals {

	private receiver: Receiver;

	private total: number;

	constructor(receiver: Receiver) {
		this.receiver = receiver;
		this.total = 0;
	}

	public subscribe(name: string): void {
		this.receiver.on("added").forChannel("cart").invoke(name);
	}

	public onAdded(payload: Added): void {
		this.total += payload.quantity;
	}

	public getTotal(): number {
		return this.total;
	}

}

class MisnamedTotals {

	private receiver: Receiver;

	constructor(receiver: Receiver) {
		this.receiver = receiver;
		this.receiver.on("added").forChannel("cart").invoke("noSuchMethod");
	}

}

class CartService {

	private transmitter: Transmitter;

	constructor(transmitter: Transmitter) {
		this.transmitter = transmitter;
	}

	public add(quantity: number): void {
		this.transmitter.send(ToContexts.GLOBALLY, "cart", "added", { quantity });
	}

	public addOn(channel: string, quantity: number): void {
		this.transmitter.send(ToContexts.GLOBALLY, channel, "added", { quantity });
	}

}

class Shop extends Component {

	constructor() {
		super("<p>shop</p>");
	}

	public add(quantity: number): void {
		this.$c().send("added", { quantity }).onChannel("cart").toContexts(ToContexts.CONTEXT);
	}

}

function errorName(fn: () => unknown): string {
	let name: string = "no error";

	try {
		fn();
	} catch (e) {
		name = (e as Error).name;
	}

	return name;
}

describe("A service's receiver from withReceiver()", () => {
	let harness: Harness<Shop>;

	beforeEach(() => {
		harness = new Harness<Shop>(() => new Shop(), { "cydran.logging.level": "WARN" });
		harness.registerSingleton("cartTotals", CartTotals, argumentsBuilder().withReceiver().build());
		harness.registerSingleton("lateTotals", LateTotals, argumentsBuilder().withReceiver().build());
		harness.registerPrototype("misnamedTotals", MisnamedTotals, argumentsBuilder().withReceiver().build());
		harness.registerSingleton("cartService", CartService, argumentsBuilder().withTransmitter().build());
		harness.start();
	});

	afterEach(() => {
		harness.stop();
	});

	test("a subscription made in the constructor gets a message sent from a component", () => {
		const totals: CartTotals = harness.getContext().getObject("cartTotals");
		harness.getComponent().add(2);

		expect(totals.getTotal()).toEqual(2);
	});

	test("the method runs with the service as this, once per message", () => {
		const totals: CartTotals = harness.getContext().getObject("cartTotals");
		harness.getComponent().add(1);

		expect(totals.getCallers()).toEqual([totals]);
	});

	test("a subscription made in the constructor gets a message sent from a Transmitter", () => {
		const totals: CartTotals = harness.getContext().getObject("cartTotals");
		const service: CartService = harness.getContext().getObject("cartService");
		service.add(3);

		expect(totals.getTotal()).toEqual(3);
	});

	test("a message on another channel doesn't reach the service", () => {
		const totals: CartTotals = harness.getContext().getObject("cartTotals");
		const service: CartService = harness.getContext().getObject("cartService");
		service.addOn("wishlist", 4);

		expect(totals.getTotal()).toEqual(0);
	});

	test("a subscription made after creation gets messages", () => {
		const totals: LateTotals = harness.getContext().getObject("lateTotals");
		totals.subscribe("onAdded");
		harness.getComponent().add(5);

		expect(totals.getTotal()).toEqual(5);
	});

	test("an unknown method name after creation throws an UnknownMethodError at subscription", () => {
		const totals: LateTotals = harness.getContext().getObject("lateTotals");

		expect(errorName(() => totals.subscribe("noSuchMethod"))).toEqual("UnknownMethodError");
	});

	test("an unknown method name in the constructor makes getObject() throw an UnknownMethodError", () => {
		expect(errorName(() => harness.getContext().getObject("misnamedTotals"))).toEqual("UnknownMethodError");
	});

	test("a service that keeps its receiver still gets messages after a garbage collection", async () => {
		const totals: CartTotals = harness.getContext().getObject("cartTotals");
		gc();
		await new Promise((resolve) => setTimeout(resolve, 0));
		gc();
		harness.getComponent().add(6);

		expect(totals.getTotal()).toEqual(6);
	});
});
