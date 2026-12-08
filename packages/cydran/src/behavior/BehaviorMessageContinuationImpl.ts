/*
 * Copyright (c) 2018-2026 The Cydran Team <https://cydran.io/>
 * SPDX-License-Identifier: MIT
 *
 * This file is part of Cydran and is licensed under the MIT License.
 * See the LICENSE file in the package root for details.
 */

import BehaviorInternals from "behavior/BehaviorInternals";
import { requireNotNull } from "util/Utils";
import SendContinuation from "continuation/SendContinuation";
import DestinationContinuation from "continuation/DestinationContinuation";
import DestinationContinuationImpl from "continuation/DestinationContinuationImpl";
import { INTERNAL_CHANNEL_NAME, ToComponents, ToContexts } from "CydranConstants";
import ComponentInternals from "component/ComponentInternals";
import { MessagePayload } from "CydranTypes";

class BehaviorMessageContinuationImpl implements SendContinuation {

	private internals: BehaviorInternals<unknown, HTMLElement | Text, unknown> | ComponentInternals;

	private messageName: string;

	private payload: MessagePayload;

	private startFrom: string;

	constructor(
		internals: BehaviorInternals<unknown, HTMLElement | Text, unknown>,
		messageName: string,
		payload: MessagePayload,
		startFrom: string
	) {
		this.internals = requireNotNull(internals, "internals");
		this.messageName = requireNotNull(messageName, "messageName");
		this.payload = payload;
		this.startFrom = startFrom;
	}

	public toContexts(propagation: ToContexts): void {
		this.internals.send(propagation, INTERNAL_CHANNEL_NAME, this.messageName, this.payload, this.startFrom);
	}

	public toComponents(propagation: ToComponents): void {
		this.internals.sendToComponents(propagation, INTERNAL_CHANNEL_NAME, this.messageName, this.payload, this.startFrom);
	}

	public onChannel(channelName: string): DestinationContinuation {
		return new DestinationContinuationImpl(this.internals, channelName, this.messageName, this.payload, this.startFrom);
	}

	public toSelf(): void {
		this.internals.message(INTERNAL_CHANNEL_NAME, this.messageName, this.payload);
	}

}

export default BehaviorMessageContinuationImpl;
