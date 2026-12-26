/*
 * Copyright (c) 2018-2026 The Cydran Team <https://cydran.io/>
 * SPDX-License-Identifier: MIT
 *
 * This file is part of Cydran and is licensed under the MIT License.
 * See the LICENSE file in the package root for details.
 */

import { describe, expect, test } from "@jest/globals";
import ReceiverArgumentResolver from "argument/resolver/ReceiverArgumentResolver";
import { Context } from "context/Context";
import GlobalContextImpl from "context/GlobalContextImpl";
import Receiver from "message/Receiver";
import { MessagePayload } from "CydranTypes";
import { UnknownMethodError } from "error/Errors";

class Service {

	public payloads: MessagePayload[] = [];

	public receiver: Receiver;

	constructor(receiver: Receiver, name: string = "onAdded") {
		this.receiver = receiver;
		this.receiver.on("added").forChannel("cart").invoke(name);
	}

	public onAdded(payload: MessagePayload): void {
		this.payloads.push(payload);
	}

}

function createContext(): Context {
	return new GlobalContextImpl().createChild();
}

describe("ReceiverArgumentResolver", () => {
	test("resolve returns a receiver", () => {
		const specimen: Receiver = new ReceiverArgumentResolver().resolve();

		expect(typeof specimen.on).toEqual("function");
	});

	test("postProcess points the receiver at the created object and adds it to the context", () => {
		const context: Context = createContext();
		const resolver: ReceiverArgumentResolver = new ReceiverArgumentResolver();
		const receiver: Receiver = resolver.resolve();
		const service: Service = new Service(receiver);

		resolver.postProcess(context, service, receiver);
		context.message("cart", "added", { quantity: 1 });

		expect(service.payloads).toEqual([{ quantity: 1 }]);
	});

	test("a receiver that hasn't been post-processed gets no messages", () => {
		const context: Context = createContext();
		const service: Service = new Service(new ReceiverArgumentResolver().resolve());

		context.message("cart", "added", { quantity: 1 });

		expect(service.payloads).toEqual([]);
	});

	test("postProcess throws an UnknownMethodError for a held name the object doesn't have", () => {
		const context: Context = createContext();
		const resolver: ReceiverArgumentResolver = new ReceiverArgumentResolver();
		const receiver: Receiver = resolver.resolve();
		const service: Service = new Service(receiver, "noSuchMethod");

		expect(() => resolver.postProcess(context, service, receiver)).toThrow(UnknownMethodError);
	});
});
