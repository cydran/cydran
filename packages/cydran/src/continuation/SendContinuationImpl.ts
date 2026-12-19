/*
 * Copyright (c) 2018-2026 The Cydran Team <https://cydran.io/>
 * SPDX-License-Identifier: MIT
 *
 * This file is part of Cydran and is licensed under the MIT License.
 * See the LICENSE file in the package root for details.
 */

import DestinationContinuation from "continuation/DestinationContinuation";
import SendContinuation from "continuation/SendContinuation";
import ComponentInternals from "component/ComponentInternals";
import { requireNotNull } from "util/Utils";
import { INTERNAL_CHANNEL_NAME, ToComponents, ToContexts } from "CydranConstants";
import DestinationContinuationImpl from "continuation/DestinationContinuationImpl";
import { MessagePayload } from "CydranTypes";

class SendContinuationImpl implements SendContinuation {

	private internals: ComponentInternals;

	private messageName: string;

	private payload: MessagePayload;

	private startFrom: string;

	constructor(internals: ComponentInternals, messageName: string, payload: MessagePayload, startFrom: string) {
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

	public toContext(): void {
		this.internals.message(INTERNAL_CHANNEL_NAME, this.messageName, this.payload);
	}

}

export default SendContinuationImpl;
