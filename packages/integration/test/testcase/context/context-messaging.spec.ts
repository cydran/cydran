/*
 * Copyright (c) 2018-2026 The Cydran Team <https://cydran.io/>
 * SPDX-License-Identifier: MIT
 *
 * This file is part of Cydran and is licensed under the MIT License.
 * See the LICENSE file in the package root for details.
 */

import { create, Context, Stage, ToContexts, MessageCallback } from "@cydran/cydran";
import { expect, describe, beforeEach, test } from "@jest/globals";

interface Message {

	channel: string;

	message: string;

	payload: any;

}

const CHANNEL_NAME: string = "test-channel";
const MESSAGE_NAME: string = "test-message";
const PAYLOAD: string = "test-payload";

describe("Context Messaging", () => {
	let stage: Stage = null as unknown as Stage;
	let context: Context = null as unknown as Context;
	let contextMessages: Message[] = [];
	let context0: Context = null as unknown as Context;
	let context0Messages: Message[] = [];
	let context0child0: Context = null as unknown as Context;
	let context0child0Messages: Message[] = [];
	let context0child0child0: Context = null as unknown as Context;
	let context0child0child0Messages: Message[] = [];
	let context0child0child1: Context = null as unknown as Context;
	let context0child0child1Messages: Message[] = [];
	let context0child1: Context = null as unknown as Context;
	let context0child1Messages: Message[] = [];
	let context0child1child0: Context = null as unknown as Context;
	let context0child1child0Messages: Message[] = [];
	let context0child1child1: Context = null as unknown as Context;
	let context0child1child1Messages: Message[] = [];
	let context1: Context = null as unknown as Context;
	let context1Messages: Message[] = [];
	let context1child0: Context = null as unknown as Context;
	let context1child0Messages: Message[] = [];
	let context1child0child0: Context = null as unknown as Context;
	let context1child0child0Messages: Message[] = [];
	let context1child0child1: Context = null as unknown as Context;
	let context1child0child1Messages: Message[] = [];
	let context1child1: Context = null as unknown as Context;
	let context1child1Messages: Message[] = [];
	let context1child1child0: Context = null as unknown as Context;
	let context1child1child0Messages: Message[] = [];
	let context1child1child1: Context = null as unknown as Context;
	let context1child1child1Messages: Message[] = [];

	function createListener(target: Message[]): MessageCallback {
		return (channel: string, message: string, payload: any) => {
			target.push({
				channel: channel,
				message: message,
				payload: payload
			});
		};
	}

	beforeEach(() => {
		stage = create("body", {
			"cydran.startup.synchronous": true
		});
		stage.start();
		context = stage.getContext();
		contextMessages = [];
		context.addListener({}, createListener(contextMessages));

		context0 = context.addChild("context0");
		context0Messages = [];
		context0.addListener({}, createListener(context0Messages));

		context0child0 = context0.addChild("context0child0");
		context0child0Messages = [];
		context0child0.addListener({}, createListener(context0child0Messages));

		context0child0child0 = context0child0.addChild("context0child0child0");
		context0child0child0Messages = [];
		context0child0child0.addListener({}, createListener(context0child0child0Messages));

		context0child0child1 = context0child0.addChild("context0child0child1");
		context0child0child1Messages = [];
		context0child0child1.addListener({}, createListener(context0child0child1Messages));

		context0child1 = context0.addChild("context0child1");
		context0child1Messages = [];
		context0child1.addListener({}, createListener(context0child1Messages));

		context0child1child0 = context0child1.addChild("context0child1child0");
		context0child1child0Messages = [];
		context0child1child0.addListener({}, createListener(context0child1child0Messages));

		context0child1child1 = context0child1.addChild("context0child1child1");
		context0child1child1Messages = [];
		context0child1child1.addListener({}, createListener(context0child1child1Messages));

		context1 = context.addChild("context1");
		context1Messages = [];
		context1.addListener({}, createListener(context1Messages));

		context1child0 = context1.addChild("context1child0");
		context1child0Messages = [];
		context1child0.addListener({}, createListener(context1child0Messages));

		context1child0child0 = context1child0.addChild("context1child0child0");
		context1child0child0Messages = [];
		context1child0child0.addListener({}, createListener(context1child0child0Messages));

		context1child0child1 = context1child0.addChild("context1child0child1");
		context1child0child1Messages = [];
		context1child0child1.addListener({}, createListener(context1child0child1Messages));

		context1child1 = context1.addChild("context1child1");
		context1child1Messages = [];
		context1child1.addListener({}, createListener(context1child1Messages));

		context1child1child0 = context1child1.addChild("context1child1child0");
		context1child1child0Messages = [];
		context1child1child0.addListener({}, createListener(context1child1child0Messages));

		context1child1child1 = context1child1.addChild("context1child1child1");
		context1child1child1Messages = [];
		context1child1child1.addListener({}, createListener(context1child1child1Messages));
	});

	function expectMessages(messages: Message[]) {
		expect(messages.length).toBe(1);
		expect(messages[0].channel).toBe(CHANNEL_NAME);
		expect(messages[0].message).toBe(MESSAGE_NAME);
		expect(messages[0].payload).toBe(PAYLOAD);
	}

	function expectNoMessages(messages: Message[]) {
		expect(messages.length).toBe(0);
	}

	test("Context Messaging - Global broadcast", () => {
		context.send(ToContexts.GLOBALLY, CHANNEL_NAME, MESSAGE_NAME, PAYLOAD);
		expectMessages(contextMessages);
		expectMessages(context0Messages);
		expectMessages(context0child0Messages);
		expectMessages(context0child0child0Messages);
		expectMessages(context0child0child1Messages);
		expectMessages(context0child1Messages);
		expectMessages(context0child1child0Messages);
		expectMessages(context0child1child1Messages);
		expectMessages(context1Messages);
		expectMessages(context1child0Messages);
		expectMessages(context1child0child0Messages);
		expectMessages(context1child0child1Messages);
		expectMessages(context1child1Messages);
		expectMessages(context1child1child0Messages);
		expectMessages(context1child1child1Messages);
	});

	test("Context Messaging - Send to context - Root", () => {
		context.send(ToContexts.CONTEXT, CHANNEL_NAME, MESSAGE_NAME, PAYLOAD);
		expectMessages(contextMessages);
		expectNoMessages(context0Messages);
		expectNoMessages(context0child0Messages);
		expectNoMessages(context0child0child0Messages);
		expectNoMessages(context0child0child1Messages);
		expectNoMessages(context0child1Messages);
		expectNoMessages(context0child1child0Messages);
		expectNoMessages(context0child1child1Messages);
		expectNoMessages(context1Messages);
		expectNoMessages(context1child0Messages);
		expectNoMessages(context1child0child0Messages);
		expectNoMessages(context1child0child1Messages);
		expectNoMessages(context1child1Messages);
		expectNoMessages(context1child1child0Messages);
		expectNoMessages(context1child1child1Messages);
	});

	test("Context Messaging - Send to context - Not Root", () => {
		context1.send(ToContexts.CONTEXT, CHANNEL_NAME, MESSAGE_NAME, PAYLOAD);
		expectNoMessages(contextMessages);
		expectNoMessages(context0Messages);
		expectNoMessages(context0child0Messages);
		expectNoMessages(context0child0child0Messages);
		expectNoMessages(context0child0child1Messages);
		expectNoMessages(context0child1Messages);
		expectNoMessages(context0child1child0Messages);
		expectNoMessages(context0child1child1Messages);
		expectMessages(context1Messages);
		expectNoMessages(context1child0Messages);
		expectNoMessages(context1child0child0Messages);
		expectNoMessages(context1child0child1Messages);
		expectNoMessages(context1child1Messages);
		expectNoMessages(context1child1child0Messages);
		expectNoMessages(context1child1child1Messages);
	});

	test("Context Messaging - Send to context - Leaf", () => {
		context1child1child1.send(ToContexts.CONTEXT, CHANNEL_NAME, MESSAGE_NAME, PAYLOAD);
		expectNoMessages(contextMessages);
		expectNoMessages(context0Messages);
		expectNoMessages(context0child0Messages);
		expectNoMessages(context0child0child0Messages);
		expectNoMessages(context0child0child1Messages);
		expectNoMessages(context0child1Messages);
		expectNoMessages(context0child1child0Messages);
		expectNoMessages(context0child1child1Messages);
		expectNoMessages(context1Messages);
		expectNoMessages(context1child0Messages);
		expectNoMessages(context1child0child0Messages);
		expectNoMessages(context1child0child1Messages);
		expectNoMessages(context1child1Messages);
		expectNoMessages(context1child1child0Messages);
		expectMessages(context1child1child1Messages);
	});

	test("Context Messaging - Send to Descendants - Root", () => {
		context.send(ToContexts.DESCENDANTS, CHANNEL_NAME, MESSAGE_NAME, PAYLOAD);
		expectNoMessages(contextMessages);
		expectMessages(context0Messages);
		expectMessages(context0child0Messages);
		expectMessages(context0child0child0Messages);
		expectMessages(context0child0child1Messages);
		expectMessages(context0child1Messages);
		expectMessages(context0child1child0Messages);
		expectMessages(context0child1child1Messages);
		expectMessages(context1Messages);
		expectMessages(context1child0Messages);
		expectMessages(context1child0child0Messages);
		expectMessages(context1child0child1Messages);
		expectMessages(context1child1Messages);
		expectMessages(context1child1child0Messages);
		expectMessages(context1child1child1Messages);
	});

	test("Context Messaging - Send to Descendants - Not Root", () => {
		context1.send(ToContexts.DESCENDANTS, CHANNEL_NAME, MESSAGE_NAME, PAYLOAD);
		expectNoMessages(contextMessages);
		expectNoMessages(context0Messages);
		expectNoMessages(context0child0Messages);
		expectNoMessages(context0child0child0Messages);
		expectNoMessages(context0child0child1Messages);
		expectNoMessages(context0child1Messages);
		expectNoMessages(context0child1child0Messages);
		expectNoMessages(context0child1child1Messages);
		expectNoMessages(context1Messages);
		expectMessages(context1child0Messages);
		expectMessages(context1child0child0Messages);
		expectMessages(context1child0child1Messages);
		expectMessages(context1child1Messages);
		expectMessages(context1child1child0Messages);
		expectMessages(context1child1child1Messages);
	});

	test("Context Messaging - Send to Descendants - Leaf", () => {
		context1child1child1.send(ToContexts.DESCENDANTS, CHANNEL_NAME, MESSAGE_NAME, PAYLOAD);
		expectNoMessages(contextMessages);
		expectNoMessages(context0Messages);
		expectNoMessages(context0child0Messages);
		expectNoMessages(context0child0child0Messages);
		expectNoMessages(context0child0child1Messages);
		expectNoMessages(context0child1Messages);
		expectNoMessages(context0child1child0Messages);
		expectNoMessages(context0child1child1Messages);
		expectNoMessages(context1Messages);
		expectNoMessages(context1child0Messages);
		expectNoMessages(context1child0child0Messages);
		expectNoMessages(context1child0child1Messages);
		expectNoMessages(context1child1Messages);
		expectNoMessages(context1child1child0Messages);
		expectNoMessages(context1child1child1Messages);
	});

	test("Context Messaging - Send to sendToImmediateChildren - Root", () => {
		context.send(ToContexts.IMMEDIATE_CHILDREN, CHANNEL_NAME, MESSAGE_NAME, PAYLOAD);
		expectNoMessages(contextMessages);
		expectMessages(context0Messages);
		expectNoMessages(context0child0Messages);
		expectNoMessages(context0child0child0Messages);
		expectNoMessages(context0child0child1Messages);
		expectNoMessages(context0child1Messages);
		expectNoMessages(context0child1child0Messages);
		expectNoMessages(context0child1child1Messages);
		expectMessages(context1Messages);
		expectNoMessages(context1child0Messages);
		expectNoMessages(context1child0child0Messages);
		expectNoMessages(context1child0child1Messages);
		expectNoMessages(context1child1Messages);
		expectNoMessages(context1child1child0Messages);
		expectNoMessages(context1child1child1Messages);
	});

	test("Context Messaging - Send to sendToImmediateChildren - Not Root", () => {
		context1.send(ToContexts.IMMEDIATE_CHILDREN, CHANNEL_NAME, MESSAGE_NAME, PAYLOAD);
		expectNoMessages(contextMessages);
		expectNoMessages(context0Messages);
		expectNoMessages(context0child0Messages);
		expectNoMessages(context0child0child0Messages);
		expectNoMessages(context0child0child1Messages);
		expectNoMessages(context0child1Messages);
		expectNoMessages(context0child1child0Messages);
		expectNoMessages(context0child1child1Messages);
		expectNoMessages(context1Messages);
		expectMessages(context1child0Messages);
		expectNoMessages(context1child0child0Messages);
		expectNoMessages(context1child0child1Messages);
		expectMessages(context1child1Messages);
		expectNoMessages(context1child1child0Messages);
		expectNoMessages(context1child1child1Messages);
	});

	test("Context Messaging - Send to sendToImmediateChildren - Leaf", () => {
		context1child1child1.send(ToContexts.IMMEDIATE_CHILDREN, CHANNEL_NAME, MESSAGE_NAME, PAYLOAD);
		expectNoMessages(contextMessages);
		expectNoMessages(context0Messages);
		expectNoMessages(context0child0Messages);
		expectNoMessages(context0child0child0Messages);
		expectNoMessages(context0child0child1Messages);
		expectNoMessages(context0child1Messages);
		expectNoMessages(context0child1child0Messages);
		expectNoMessages(context0child1child1Messages);
		expectNoMessages(context1Messages);
		expectNoMessages(context1child0Messages);
		expectNoMessages(context1child0child0Messages);
		expectNoMessages(context1child0child1Messages);
		expectNoMessages(context1child1Messages);
		expectNoMessages(context1child1child0Messages);
		expectNoMessages(context1child1child1Messages);
	});

	test("Context Messaging - Send to sendToParent - Root", () => {
		context.send(ToContexts.PARENT, CHANNEL_NAME, MESSAGE_NAME, PAYLOAD);
		expectMessages(contextMessages);
		expectNoMessages(context0Messages);
		expectNoMessages(context0child0Messages);
		expectNoMessages(context0child0child0Messages);
		expectNoMessages(context0child0child1Messages);
		expectNoMessages(context0child1Messages);
		expectNoMessages(context0child1child0Messages);
		expectNoMessages(context0child1child1Messages);
		expectNoMessages(context1Messages);
		expectNoMessages(context1child0Messages);
		expectNoMessages(context1child0child0Messages);
		expectNoMessages(context1child0child1Messages);
		expectNoMessages(context1child1Messages);
		expectNoMessages(context1child1child0Messages);
		expectNoMessages(context1child1child1Messages);
	});

	test("Context Messaging - Send to sendToParent - Not Root", () => {
		context1.send(ToContexts.PARENT, CHANNEL_NAME, MESSAGE_NAME, PAYLOAD);
		expectMessages(contextMessages);
		expectNoMessages(context0Messages);
		expectNoMessages(context0child0Messages);
		expectNoMessages(context0child0child0Messages);
		expectNoMessages(context0child0child1Messages);
		expectNoMessages(context0child1Messages);
		expectNoMessages(context0child1child0Messages);
		expectNoMessages(context0child1child1Messages);
		expectNoMessages(context1Messages);
		expectNoMessages(context1child0Messages);
		expectNoMessages(context1child0child0Messages);
		expectNoMessages(context1child0child1Messages);
		expectNoMessages(context1child1Messages);
		expectNoMessages(context1child1child0Messages);
		expectNoMessages(context1child1child1Messages);
	});

	test("Context Messaging - Send to sendToParent - Leaf", () => {
		context1child1child1.send(ToContexts.PARENT, CHANNEL_NAME, MESSAGE_NAME, PAYLOAD);
		expectNoMessages(contextMessages);
		expectNoMessages(context0Messages);
		expectNoMessages(context0child0Messages);
		expectNoMessages(context0child0child0Messages);
		expectNoMessages(context0child0child1Messages);
		expectNoMessages(context0child1Messages);
		expectNoMessages(context0child1child0Messages);
		expectNoMessages(context0child1child1Messages);
		expectNoMessages(context1Messages);
		expectNoMessages(context1child0Messages);
		expectNoMessages(context1child0child0Messages);
		expectNoMessages(context1child0child1Messages);
		expectMessages(context1child1Messages);
		expectNoMessages(context1child1child0Messages);
		expectNoMessages(context1child1child1Messages);
	});

	test("Context Messaging - Send to sendToParents - Root", () => {
		context.send(ToContexts.PARENTS, CHANNEL_NAME, MESSAGE_NAME, PAYLOAD);
		expectMessages(contextMessages);
		expectNoMessages(context0Messages);
		expectNoMessages(context0child0Messages);
		expectNoMessages(context0child0child0Messages);
		expectNoMessages(context0child0child1Messages);
		expectNoMessages(context0child1Messages);
		expectNoMessages(context0child1child0Messages);
		expectNoMessages(context0child1child1Messages);
		expectNoMessages(context1Messages);
		expectNoMessages(context1child0Messages);
		expectNoMessages(context1child0child0Messages);
		expectNoMessages(context1child0child1Messages);
		expectNoMessages(context1child1Messages);
		expectNoMessages(context1child1child0Messages);
		expectNoMessages(context1child1child1Messages);
	});

	test("Context Messaging - Send to sendToParents - Not Root", () => {
		context1child1.send(ToContexts.PARENTS, CHANNEL_NAME, MESSAGE_NAME, PAYLOAD);
		expectMessages(contextMessages);
		expectNoMessages(context0Messages);
		expectNoMessages(context0child0Messages);
		expectNoMessages(context0child0child0Messages);
		expectNoMessages(context0child0child1Messages);
		expectNoMessages(context0child1Messages);
		expectNoMessages(context0child1child0Messages);
		expectNoMessages(context0child1child1Messages);
		expectMessages(context1Messages);
		expectNoMessages(context1child0Messages);
		expectNoMessages(context1child0child0Messages);
		expectNoMessages(context1child0child1Messages);
		expectNoMessages(context1child1Messages);
		expectNoMessages(context1child1child0Messages);
		expectNoMessages(context1child1child1Messages);
	});

	test("Context Messaging - Send to sendToParents - Leaf", () => {
		context1child1child1.send(ToContexts.PARENTS, CHANNEL_NAME, MESSAGE_NAME, PAYLOAD);
		expectMessages(contextMessages);
		expectNoMessages(context0Messages);
		expectNoMessages(context0child0Messages);
		expectNoMessages(context0child0child0Messages);
		expectNoMessages(context0child0child1Messages);
		expectNoMessages(context0child1Messages);
		expectNoMessages(context0child1child0Messages);
		expectNoMessages(context0child1child1Messages);
		expectMessages(context1Messages);
		expectNoMessages(context1child0Messages);
		expectNoMessages(context1child0child0Messages);
		expectNoMessages(context1child0child1Messages);
		expectMessages(context1child1Messages);
		expectNoMessages(context1child1child0Messages);
		expectNoMessages(context1child1child1Messages);
	});

	test("Context Messaging - Send to Root", () => {
		context.send(ToContexts.ROOT, CHANNEL_NAME, MESSAGE_NAME, PAYLOAD);
		expectMessages(contextMessages);
		expectNoMessages(context0Messages);
		expectNoMessages(context0child0Messages);
		expectNoMessages(context0child0child0Messages);
		expectNoMessages(context0child0child1Messages);
		expectNoMessages(context0child1Messages);
		expectNoMessages(context0child1child0Messages);
		expectNoMessages(context0child1child1Messages);
		expectNoMessages(context1Messages);
		expectNoMessages(context1child0Messages);
		expectNoMessages(context1child0child0Messages);
		expectNoMessages(context1child0child1Messages);
		expectNoMessages(context1child1Messages);
		expectNoMessages(context1child1child0Messages);
		expectNoMessages(context1child1child1Messages);
	});

	test("Context Messaging - Send to immediate children with path", () => {
		context1child1child1.send(ToContexts.IMMEDIATE_CHILDREN, CHANNEL_NAME, MESSAGE_NAME, PAYLOAD, "../..");
		expectNoMessages(contextMessages);
		expectNoMessages(context0Messages);
		expectNoMessages(context0child0Messages);
		expectNoMessages(context0child0child0Messages);
		expectNoMessages(context0child0child1Messages);
		expectNoMessages(context0child1Messages);
		expectNoMessages(context0child1child0Messages);
		expectNoMessages(context0child1child1Messages);
		expectNoMessages(context1Messages);
		expectMessages(context1child0Messages);
		expectNoMessages(context1child0child0Messages);
		expectNoMessages(context1child0child1Messages);
		expectMessages(context1child1Messages);
		expectNoMessages(context1child1child0Messages);
		expectNoMessages(context1child1child1Messages);
	});

	test("Context Messaging - Send to immediate children with shallow path", () => {
		context1child1child1.send(ToContexts.IMMEDIATE_CHILDREN, CHANNEL_NAME, MESSAGE_NAME, PAYLOAD, "..");
		expectNoMessages(contextMessages);
		expectNoMessages(context0Messages);
		expectNoMessages(context0child0Messages);
		expectNoMessages(context0child0child0Messages);
		expectNoMessages(context0child0child1Messages);
		expectNoMessages(context0child1Messages);
		expectNoMessages(context0child1child0Messages);
		expectNoMessages(context0child1child1Messages);
		expectNoMessages(context1Messages);
		expectNoMessages(context1child0Messages);
		expectNoMessages(context1child0child0Messages);
		expectNoMessages(context1child0child1Messages);
		expectNoMessages(context1child1Messages);
		expectMessages(context1child1child0Messages);
		expectMessages(context1child1child1Messages);
	});

	test("Context Messaging - Send to immediate children with literal path", () => {
		context1child1child1.send(ToContexts.IMMEDIATE_CHILDREN, CHANNEL_NAME, MESSAGE_NAME, PAYLOAD, "/context0/context0child0");
		expectNoMessages(contextMessages);
		expectNoMessages(context0Messages);
		expectNoMessages(context0child0Messages);
		expectMessages(context0child0child0Messages);
		expectMessages(context0child0child1Messages);
		expectNoMessages(context0child1Messages);
		expectNoMessages(context0child1child0Messages);
		expectNoMessages(context0child1child1Messages);
		expectNoMessages(context1Messages);
		expectNoMessages(context1child0Messages);
		expectNoMessages(context1child0child0Messages);
		expectNoMessages(context1child0child1Messages);
		expectNoMessages(context1child1Messages);
		expectNoMessages(context1child1child0Messages);
		expectNoMessages(context1child1child1Messages);
	});

	test("Context Messaging - Send to immediate children with relative path with dot", () => {
		context.send(ToContexts.IMMEDIATE_CHILDREN, CHANNEL_NAME, MESSAGE_NAME, PAYLOAD, "context0/./context0child0");
		expectNoMessages(contextMessages);
		expectNoMessages(context0Messages);
		expectNoMessages(context0child0Messages);
		expectMessages(context0child0child0Messages);
		expectMessages(context0child0child1Messages);
		expectNoMessages(context0child1Messages);
		expectNoMessages(context0child1child0Messages);
		expectNoMessages(context0child1child1Messages);
		expectNoMessages(context1Messages);
		expectNoMessages(context1child0Messages);
		expectNoMessages(context1child0child0Messages);
		expectNoMessages(context1child0child1Messages);
		expectNoMessages(context1child1Messages);
		expectNoMessages(context1child1child0Messages);
		expectNoMessages(context1child1child1Messages);
	});

	test("Context Messaging - Send to immediate children with relative path with parent dot dot", () => {
		context.send(ToContexts.IMMEDIATE_CHILDREN, CHANNEL_NAME, MESSAGE_NAME, PAYLOAD, "context0/../context0/context0child0");
		expectNoMessages(contextMessages);
		expectNoMessages(context0Messages);
		expectNoMessages(context0child0Messages);
		expectMessages(context0child0child0Messages);
		expectMessages(context0child0child1Messages);
		expectNoMessages(context0child1Messages);
		expectNoMessages(context0child1child0Messages);
		expectNoMessages(context0child1child1Messages);
		expectNoMessages(context1Messages);
		expectNoMessages(context1child0Messages);
		expectNoMessages(context1child0child0Messages);
		expectNoMessages(context1child0child1Messages);
		expectNoMessages(context1child1Messages);
		expectNoMessages(context1child1child0Messages);
		expectNoMessages(context1child1child1Messages);
	});

	test("Context Messaging - Send to immediate children with literal path with dot", () => {
		context.send(ToContexts.IMMEDIATE_CHILDREN, CHANNEL_NAME, MESSAGE_NAME, PAYLOAD, "/context0/./context0child0");
		expectNoMessages(contextMessages);
		expectNoMessages(context0Messages);
		expectNoMessages(context0child0Messages);
		expectMessages(context0child0child0Messages);
		expectMessages(context0child0child1Messages);
		expectNoMessages(context0child1Messages);
		expectNoMessages(context0child1child0Messages);
		expectNoMessages(context0child1child1Messages);
		expectNoMessages(context1Messages);
		expectNoMessages(context1child0Messages);
		expectNoMessages(context1child0child0Messages);
		expectNoMessages(context1child0child1Messages);
		expectNoMessages(context1child1Messages);
		expectNoMessages(context1child1child0Messages);
		expectNoMessages(context1child1child1Messages);
	});

	test("Context Messaging - Send to immediate children with literal path with parent dot dot", () => {
		context.send(ToContexts.IMMEDIATE_CHILDREN, CHANNEL_NAME, MESSAGE_NAME, PAYLOAD, "/context0/../context0/context0child0");
		expectNoMessages(contextMessages);
		expectNoMessages(context0Messages);
		expectNoMessages(context0child0Messages);
		expectMessages(context0child0child0Messages);
		expectMessages(context0child0child1Messages);
		expectNoMessages(context0child1Messages);
		expectNoMessages(context0child1child0Messages);
		expectNoMessages(context0child1child1Messages);
		expectNoMessages(context1Messages);
		expectNoMessages(context1child0Messages);
		expectNoMessages(context1child0child0Messages);
		expectNoMessages(context1child0child1Messages);
		expectNoMessages(context1child1Messages);
		expectNoMessages(context1child1child0Messages);
		expectNoMessages(context1child1child1Messages);
	});

	test("Context Messaging - Send to immediate children with path relative to current context with parent dot dot", () => {
		context.send(ToContexts.IMMEDIATE_CHILDREN, CHANNEL_NAME, MESSAGE_NAME, PAYLOAD, "./context0/../context0/context0child0");
		expectNoMessages(contextMessages);
		expectNoMessages(context0Messages);
		expectNoMessages(context0child0Messages);
		expectMessages(context0child0child0Messages);
		expectMessages(context0child0child1Messages);
		expectNoMessages(context0child1Messages);
		expectNoMessages(context0child1child0Messages);
		expectNoMessages(context0child1child1Messages);
		expectNoMessages(context1Messages);
		expectNoMessages(context1child0Messages);
		expectNoMessages(context1child0child0Messages);
		expectNoMessages(context1child0child1Messages);
		expectNoMessages(context1child1Messages);
		expectNoMessages(context1child1child0Messages);
		expectNoMessages(context1child1child1Messages);
	});

	// "context0/./child0"
	// "context0/../context0/child0"
	describe("a path from the root context", () => {
		function allMessages(): Message[][] {
			return [
				contextMessages,
				context0Messages,
				context0child0Messages,
				context0child0child0Messages,
				context0child0child1Messages,
				context0child1Messages,
				context0child1child0Messages,
				context0child1child1Messages,
				context1Messages,
				context1child0Messages,
				context1child0child0Messages,
				context1child0child1Messages,
				context1child1Messages,
				context1child1child0Messages,
				context1child1child1Messages
			];
		}

		function expectOnly(received: Message[]): void {
			for (const messages of allMessages()) {
				if (messages === received) {
					expectMessages(messages);
				} else {
					expectNoMessages(messages);
				}
			}
		}

		test("with one name starts at that child of the root context", () => {
			context1child1child1.send(ToContexts.CONTEXT, CHANNEL_NAME, MESSAGE_NAME, PAYLOAD, "/context0");
			expectOnly(context0Messages);
		});

		test("with two names starts at that grandchild of the root context", () => {
			context1child1child1.send(ToContexts.CONTEXT, CHANNEL_NAME, MESSAGE_NAME, PAYLOAD, "/context0/context0child1");
			expectOnly(context0child1Messages);
		});

		test("with three names starts at that great-grandchild of the root context", () => {
			context1child1child1.send(
				ToContexts.CONTEXT,
				CHANNEL_NAME,
				MESSAGE_NAME,
				PAYLOAD,
				"/context0/context0child0/context0child0child1"
			);
			expectOnly(context0child0child1Messages);
		});

		test("with no name starts at the root context", () => {
			context1child1child1.send(ToContexts.CONTEXT, CHANNEL_NAME, MESSAGE_NAME, PAYLOAD, "/");
			expectOnly(contextMessages);
		});

		test("with one name reaches that child's children", () => {
			context1child1child1.send(ToContexts.IMMEDIATE_CHILDREN, CHANNEL_NAME, MESSAGE_NAME, PAYLOAD, "/context0");
			for (const messages of allMessages()) {
				if (messages === context0child0Messages || messages === context0child1Messages) {
					expectMessages(messages);
				} else {
					expectNoMessages(messages);
				}
			}
		});
	});
});
