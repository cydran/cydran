/*
 * Copyright (c) 2018-2026 The Cydran Team <https://cydran.io/>
 * SPDX-License-Identifier: MIT
 *
 * This file is part of Cydran and is licensed under the MIT License.
 * See the LICENSE file in the package root for details.
 */

import ReceiverImpl from "message/ReceiverImpl";
import ArgumentResolver from "argument/ArgumentResolver";
import { Context } from "context/Context";
import Receiver from "message/Receiver";
import { CallBackThisObject } from "CydranTypes";
import { requireNotNull } from "util/Utils";

class ReceiverArgumentResolver implements ArgumentResolver<Receiver> {

	public resolve(): Receiver {
		// The target is the object being created, which exists only once postProcess() runs
		return new ReceiverImpl(null);
	}

	public postProcess(context: Context, targetObject: unknown, param: unknown): void {
		requireNotNull(context, "context");
		requireNotNull(targetObject, "targetObject");
		requireNotNull(param, "param");

		const receiver: ReceiverImpl = param as ReceiverImpl;
		receiver.setTarget(targetObject as CallBackThisObject);
		context.addListener(receiver, receiver.message);
	}

}

export default ReceiverArgumentResolver;
