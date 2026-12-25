/*
 * Copyright (c) 2018-2026 The Cydran Team <https://cydran.io/>
 * SPDX-License-Identifier: MIT
 *
 * This file is part of Cydran and is licensed under the MIT License.
 * See the LICENSE file in the package root for details.
 */

import Listener from "message/Listener";
import Receiver from "message/Receiver";
import ListenerImpl from "message/ListenerImpl";
import { INTERNAL_CHANNEL_NAME } from "CydranConstants";
import { isDefined, requireNotNull, resolveNamedMethod } from "util/Utils";
import OnContinuation from "continuation/OnContinuation";
import SimpleMap from "interface/SimpleMap";
import { CallBackThisObject, MessagePayload } from "CydranTypes";

interface PendingSubscription {

	channelName: string;

	messageName: string;

	name: string;

	before?: () => void;

	after?: () => void;

}

class ReceiverImpl implements Receiver {

	private listeners: SimpleMap<Listener>;

	private thisObject: CallBackThisObject;

	private pending: PendingSubscription[];

	constructor(thisObject: CallBackThisObject) {
		this.listeners = {};
		this.pending = [];
		this.setTarget(thisObject);
	}

	public setTarget(thisObject: CallBackThisObject): void {
		this.thisObject = thisObject;

		if (isDefined(thisObject)) {
			// Subscriptions made before there was a target, such as in a service's constructor, are resolved now
			const held: PendingSubscription[] = this.pending;
			this.pending = [];

			for (const subscription of held) {
				this.subscribe(
					subscription.channelName,
					subscription.messageName,
					subscription.name,
					subscription.before,
					subscription.after
				);
			}
		}
	}

	public message(channelName: string, messageName: string, payload?: MessagePayload): void {
		requireNotNull(channelName, "channelName");
		requireNotNull(messageName, "messageName");

		const actualPayload: MessagePayload = payload === null || payload === undefined ? {} : payload;
		const listener: Listener = this.listeners[channelName];

		if (isDefined(listener)) {
			listener.receive(messageName, actualPayload);
		}
	}

	public $release(): void {
		this.listeners = {};
		this.pending = [];
	}

	public on(messageName: string): OnContinuation {
		requireNotNull(messageName, "messageName");

		// eslint-disable-next-line @typescript-eslint/no-this-alias
		const mine: ReceiverImpl = this;

		return {
			forChannel: (channelName: string) => {
				requireNotNull(channelName, "channelName");

				return {
					invoke: (name: string, before?: () => void, after?: () => void) => {
						mine.subscribe(channelName, messageName, name, before, after);
					}
				};
			},
			invoke: (name: string, before?: () => void, after?: () => void) => {
				mine.subscribe(INTERNAL_CHANNEL_NAME, messageName, name, before, after);
			}
		};
	}

	private subscribe(channelName: string, messageName: string, name: string, before?: () => void, after?: () => void): void {
		if (isDefined(this.thisObject)) {
			const callback: (payload: MessagePayload) => void = resolveNamedMethod(this.thisObject, name) as (
				payload: MessagePayload
			) => void;
			this.listenTo(channelName, messageName, callback, before, after);
		} else {
			requireNotNull(name, "name");
			this.pending.push({ channelName, messageName, name, before, after });
		}
	}

	public listenTo(
		channelName: string,
		messageName: string,
		callback: (payload: MessagePayload) => void,
		before?: () => void,
		after?: () => void
	): void {
		requireNotNull(channelName, "channelName");
		requireNotNull(messageName, "messageName");
		requireNotNull(callback, "callback");

		if (!isDefined(this.listeners[channelName])) {
			this.listeners[channelName] = new ListenerImpl(() => this.thisObject);
		}

		const listener: Listener = this.listeners[channelName];

		listener.register(messageName, callback, before, after);
	}

}

export default ReceiverImpl;
