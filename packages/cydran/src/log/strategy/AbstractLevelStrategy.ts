/*
 * Copyright (c) 2018-2027 The Cydran Team <https://cydran.io/>
 * SPDX-License-Identifier: MIT
 *
 * This file is part of Cydran and is licensed under the MIT License.
 * See the LICENSE file in the package root for details.
 */

import { JSType } from "CydranConstants";
import { Appender } from "log/appender/Appender";
import { LevelStrategy } from "log/strategy/LevelStrategy";
import { compositeArray, isDefined } from "util/Utils";
import { LogArgument } from "CydranTypes";

// Returns the last value when it is an Error, so it can be passed to the appenders as their error argument; null otherwise.
const withStack = (values: LogArgument[]): Error | null => {
	const last: LogArgument = values.length > 0 ? values[values.length - 1] : null;
	const forStackOut: Error | null = last instanceof Error ? last : null;
	return forStackOut;
};

const resolvemsgBase = (primaryMsgFn: () => string, logLabel: string, appender: Appender): string => {
	try {
		return primaryMsgFn();
	} catch (ex) {
		appender.error(logLabel, "issue resolving log msg:", ex);
		return "";
	}
};

// Turns a logged value into the text that replaces its placeholder. It never throws: an object that JSON can't
// handle (a cycle, a BigInt, or a throwing toJSON or getter) falls back to String(), then to Object.prototype.toString().
const toLogText = (value: LogArgument): string => {
	let text: string | undefined = undefined;

	if (typeof value == JSType.OBJ) {
		try {
			text = JSON.stringify(value);
		} catch {
			text = undefined;
		}
	} else {
		text = String(value);
	}

	if (typeof text != JSType.STR) {
		try {
			text = String(value);
		} catch {
			text = Object.prototype.toString.call(value);
		}
	}

	return text as string;
};

type LogParts = { e2send: Error | null; msg2Log: string; wkArgs: LogArgument[] };

export abstract class AbstractLevelStrategy implements LevelStrategy {

	abstract getLevel(): string;

	public ifTrace(logLabel: string, appenders: Appender[], primaryMsgFn: () => string, moreArgs: LogArgument[]): void {
		for (const appender of appenders) {
			const msgBase: string = resolvemsgBase(primaryMsgFn, logLabel, appender);
			const lpts: LogParts = this.buildParts(msgBase, moreArgs);
			appender.trace(logLabel, lpts.msg2Log, lpts.e2send, lpts.wkArgs);
		}
	}

	public ifDebug(logLabel: string, appenders: Appender[], primaryMsgFn: () => string, moreArgs: LogArgument[]): void {
		for (const appender of appenders) {
			const msgBase: string = resolvemsgBase(primaryMsgFn, logLabel, appender);
			const lpts: LogParts = this.buildParts(msgBase, moreArgs);
			appender.debug(logLabel, lpts.msg2Log, lpts.e2send, lpts.wkArgs);
		}
	}

	public ifInfo(logLabel: string, appenders: Appender[], primaryMsgFn: () => string, moreArgs: LogArgument[]): void {
		for (const appender of appenders) {
			const msgBase: string = resolvemsgBase(primaryMsgFn, logLabel, appender);
			const lpts: LogParts = this.buildParts(msgBase, moreArgs);
			appender.info(logLabel, lpts.msg2Log, lpts.e2send, lpts.wkArgs);
		}
	}

	public ifWarn(logLabel: string, appenders: Appender[], primaryMsgFn: () => string, moreArgs: LogArgument[]): void {
		for (const appender of appenders) {
			const msgBase: string = resolvemsgBase(primaryMsgFn, logLabel, appender);
			const lpts: LogParts = this.buildParts(msgBase, moreArgs);
			appender.warn(logLabel, lpts.msg2Log, lpts.e2send, lpts.wkArgs);
		}
	}

	public ifError(logLabel: string, appenders: Appender[], primaryMsgFn: () => string, moreArgs: LogArgument[]): void {
		for (const appender of appenders) {
			const msgBase: string = resolvemsgBase(primaryMsgFn, logLabel, appender);
			const lpts: LogParts = this.buildParts(msgBase, moreArgs);
			appender.error(logLabel, lpts.msg2Log, lpts.e2send, lpts.wkArgs);
		}
	}

	public ifFatal(logLabel: string, appenders: Appender[], primaryMsgFn: () => string, moreArgs: LogArgument[]): void {
		for (const appender of appenders) {
			const msgBase: string = resolvemsgBase(primaryMsgFn, logLabel, appender);
			const lpts: LogParts = this.buildParts(msgBase, moreArgs);
			appender.fatal(logLabel, lpts.msg2Log, lpts.e2send, lpts.wkArgs);
		}
	}

	public trace(logLabel: string, appenders: Appender[], msgBase: string, moreArgs: LogArgument[]): void {
		const lpts: LogParts = this.buildParts(msgBase, moreArgs);

		for (const appender of appenders) {
			appender.trace(logLabel, lpts.msg2Log, lpts.e2send, lpts.wkArgs);
		}
	}

	public debug(logLabel: string, appenders: Appender[], msgBase: string, moreArgs: LogArgument[]): void {
		const lpts: LogParts = this.buildParts(msgBase, moreArgs);

		for (const appender of appenders) {
			appender.debug(logLabel, lpts.msg2Log, lpts.e2send, lpts.wkArgs);
		}
	}

	public info(logLabel: string, appenders: Appender[], msgBase: string, moreArgs: LogArgument[]): void {
		const lpts: LogParts = this.buildParts(msgBase, moreArgs);

		for (const appender of appenders) {
			appender.info(logLabel, lpts.msg2Log, lpts.e2send, lpts.wkArgs);
		}
	}

	public warn(logLabel: string, appenders: Appender[], msgBase: string, moreArgs: LogArgument[]): void {
		const lpts: LogParts = this.buildParts(msgBase, moreArgs);

		for (const appender of appenders) {
			appender.warn(logLabel, lpts.msg2Log, lpts.e2send, lpts.wkArgs);
		}
	}

	public error(logLabel: string, appenders: Appender[], msgBase: string, moreArgs: LogArgument[]): void {
		const lpts: LogParts = this.buildParts(msgBase, moreArgs);

		for (const appender of appenders) {
			appender.error(logLabel, lpts.msg2Log, lpts.e2send, lpts.wkArgs);
		}
	}

	public fatal(logLabel: string, appenders: Appender[], msgBase: string, moreArgs: LogArgument[]): void {
		const lpts: LogParts = this.buildParts(msgBase, moreArgs);

		for (const appender of appenders) {
			appender.fatal(logLabel, lpts.msg2Log, lpts.e2send, lpts.wkArgs);
		}
	}

	abstract isTrace(): boolean;

	abstract isDebug(): boolean;

	abstract isInfo(): boolean;

	abstract isWarn(): boolean;

	abstract isError(): boolean;

	abstract isFatal(): boolean;

	private buildParts(msg: string, wkargs: LogArgument[]): LogParts {
		const vals: string[] = [];

		for (const v of wkargs) {
			vals.push(toLogText(v));
		}

		const result = {
			e2send: withStack(wkargs),
			msg2Log: compositeArray(msg, vals),
			wkArgs: wkargs.length > 0 ? [...wkargs] : []
		};

		if (isDefined(result.e2send)) {
			result.wkArgs = result.wkArgs.slice(0, result.wkArgs.length - 1);
		}

		return result;
	}

}
