/*
 * Copyright (c) 2018-2026 The Cydran Team <https://cydran.io/>
 * SPDX-License-Identifier: MIT
 *
 * This file is part of Cydran and is licensed under the MIT License.
 * See the LICENSE file in the package root for details.
 */

import { assertNoErrorThrown, assertNullGuarded } from "test/TestUtils";
import DigestionCandidateConsumer from "digest/DigestionCandidateConsumer";
import DigestionCandidate from "digest/DigestionCandidate";
import AbstractBehavior from "behavior/AbstractBehavior";
import Mediator from "mediator/Mediator";
import BehaviorDependencies from "behavior/BehaviorDependencies";
import Behavior from "behavior/Behavior";
import BehaviorTransitions from "behavior/BehaviorTransitions";
import { JSType, ToContexts } from "CydranConstants";
import { describe, expect, test } from "@jest/globals";
import GlobalContextImpl from "context/GlobalContextImpl";
import { Context } from "context/Context";
import Logger from "log/Logger";

class TestDigestionCandidateConsumer implements DigestionCandidateConsumer {

	public add(key: string, mediators: DigestionCandidate[]): void {
		// do nothing
	}

}

class TestBehavior extends AbstractBehavior<any, any, any> {

	public bridgeProxy(name: string): void {
		this.bridge(name);
	}

	public mediateProxy<T>(expression: string): Mediator<T> {
		return this.mediate(expression);
	}

	public syncProxy(): any {
		this.sync();
	}

	public loggerProxy(): Logger {
		return this.getLogger();
	}

	public setLoggerNameProxy(name: string): void {
		this.setLoggerName(name);
	}

	protected wire(): void {
		// Intentionally do nothing
	}

	protected unwire(): void {
		// Intentionally do nothing
	}

}

const CHANNEL_NAME: string = "channelName";
const MESSAGE_NAME: string = "messageName";
const PAYLOAD: string = "payload";
const context: Context = new GlobalContextImpl();

const dependencies: BehaviorDependencies = {
	el: document.body,
	expression: "true",
	model: null,
	parent: null,
	prefix: "prefix",
	behaviorPrefix: "behaviorPrefix",
	validated: false,
	mutable: true
};

function createBehavior(): TestBehavior {
	const specimen: Behavior<any, any, any> = new TestBehavior();
	specimen.tell(BehaviorTransitions.INIT, dependencies);

	return specimen as TestBehavior;
}

describe("AbstractBehavior", () => {
	test("Non-null context", () => {
		expect(context).not.toBeNull();
	});

	test("getObject() - null id", () => {
		assertNullGuarded("id", () => createBehavior().getObject(null));
	});

	test("getObject() - invalid id", () => {
		assertNullGuarded("id must be valid", () => createBehavior().getObject("Invalid/ id!"), "ValidationError");
	});

	test("message - self() - null channelName", () => {
		assertNullGuarded(CHANNEL_NAME, () => createBehavior().send(MESSAGE_NAME, PAYLOAD).onChannel(null).toSelf());
	});

	test("message - self() - null messageName", () => {
		assertNullGuarded(MESSAGE_NAME, () => createBehavior().send(null, PAYLOAD).onChannel(CHANNEL_NAME).toSelf());
	});

	test("message - self() - null payload", () => {
		assertNoErrorThrown(() => createBehavior().send(MESSAGE_NAME, null).onChannel(CHANNEL_NAME).toSelf());
	});

	test("message - context() - null channelName", () => {
		assertNullGuarded(CHANNEL_NAME, () =>
			createBehavior().send(MESSAGE_NAME, PAYLOAD).onChannel(null).toContexts(ToContexts.CONTEXT));
	});

	test("message - context() - null messageName", () => {
		assertNullGuarded(MESSAGE_NAME, () =>
			createBehavior().send(null, PAYLOAD).onChannel(CHANNEL_NAME).toContexts(ToContexts.CONTEXT));
	});

	test("getId()", () => {
		const specimen: Behavior<any, any, any> = new TestBehavior();
		specimen.tell(BehaviorTransitions.INIT, dependencies);
		expect(specimen.getId()).not.toBeNull();
		expect(typeof specimen.getId()).toEqual(JSType.STR);
	});

	test("on() - null messageName", () => {
		assertNullGuarded("messageName", () => createBehavior().on(null));
	});

	test("on().forChannel() - null channelName", () => {
		assertNullGuarded("channelName", () => createBehavior().on(MESSAGE_NAME).forChannel(null));
	});

	test("on().forChannel().invoke() - null name", () => {
		assertNullGuarded("name", () => createBehavior().on(MESSAGE_NAME).forChannel(CHANNEL_NAME).invoke(null));
	});

	test("on().invoke() - null name", () => {
		assertNullGuarded("name", () => createBehavior().on(MESSAGE_NAME).invoke(null));
	});

	test("bridge() - null name", () => {
		assertNullGuarded("name", () => createBehavior().bridgeProxy(null as unknown as string));
	});

	test("mediate() - null expression", () => {
		assertNullGuarded("expression", () => createBehavior().mediateProxy(null as unknown as string));
	});

	test("sync() - null fn", () => {
		// TODO - Implement
	});

	test("sync() - null args", () => {
		// TODO - Implement
	});

	describe("logger", () => {
		test("is keyed behavior-<id> with the behavior's own id", () => {
			const specimen: TestBehavior = createBehavior();

			expect(specimen.loggerProxy().getKey()).toEqual("behavior-" + specimen.getId());
			expect(specimen.loggerProxy().getKey()).not.toContain("undefined");
		});

		test("gives two behaviors different keys", () => {
			expect(createBehavior().loggerProxy().getKey()).not.toEqual(createBehavior().loggerProxy().getKey());
		});

		test("is labeled with the behavior attribute and id", () => {
			const specimen: TestBehavior = createBehavior();

			expect(specimen.loggerProxy().getLabel()).toEqual("Behavior[behaviorPrefix] " + specimen.getId());
		});

		test("setLoggerName replaces the label and keeps the key", () => {
			const specimen: TestBehavior = createBehavior();
			const key: string = specimen.loggerProxy().getKey();
			specimen.setLoggerNameProxy("Custom");

			expect(specimen.loggerProxy().getKey()).toEqual(key);
			expect(specimen.loggerProxy().getLabel()).toEqual("Custom");
		});

		test("setLoggerName before initialization is kept as the label", () => {
			const specimen: TestBehavior = new TestBehavior();
			specimen.setLoggerNameProxy("Early");
			specimen.tell(BehaviorTransitions.INIT, dependencies);

			expect(specimen.loggerProxy().getLabel()).toEqual("Early");
			expect(specimen.loggerProxy().getKey()).toEqual("behavior-" + specimen.getId());
		});
	});
});
