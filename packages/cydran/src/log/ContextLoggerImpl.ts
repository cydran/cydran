/*
 * Copyright (c) 2018-2026 The Cydran Team <https://cydran.io/>
 * SPDX-License-Identifier: MIT
 *
 * This file is part of Cydran and is licensed under the MIT License.
 * See the LICENSE file in the package root for details.
 */

import Logger from "log/Logger";
import { Context } from "context/Context";
import GlobalContextHolder from "context/GlobalContextHolder";
import { isDefined, requireNotNull } from "util/Utils";
import { LogArgument } from "CydranTypes";

/**
 * A {@link Logger} that follows a context: it resolves its logger in the context the context function returns (the
 * global context while that is null or undefined) on first use, and again whenever that context changes. So it reads
 * that context's logging properties, and its key gets that context's segments.
 */
class ContextLoggerImpl implements Logger {

	private contextFn: () => Context;

	private key: string;

	private label: string;

	private context: Context;

	private logger: Logger;

	constructor(contextFn: () => Context, key: string, label?: string) {
		this.contextFn = requireNotNull(contextFn, "contextFn");
		this.key = requireNotNull(key, "key");
		this.label = label ?? key;
		this.context = null;
		this.logger = null;
	}

	public getKey(): string {
		return this.key;
	}

	public getLabel(): string {
		return this.label;
	}

	public getLevel(): string {
		return (this.getLogger() as Logger & { getLevel(): string }).getLevel();
	}

	public trace(primaryMsg: string, ...moreArgs: LogArgument[]): void {
		this.getLogger().trace(primaryMsg, ...moreArgs);
	}

	public debug(primaryMsg: string, ...moreArgs: LogArgument[]): void {
		this.getLogger().debug(primaryMsg, ...moreArgs);
	}

	public info(primaryMsg: string, ...moreArgs: LogArgument[]): void {
		this.getLogger().info(primaryMsg, ...moreArgs);
	}

	public warn(primaryMsg: string, ...moreArgs: LogArgument[]): void {
		this.getLogger().warn(primaryMsg, ...moreArgs);
	}

	public error(primaryMsg: string, ...moreArgs: LogArgument[]): void {
		this.getLogger().error(primaryMsg, ...moreArgs);
	}

	public fatal(primaryMsg: string, ...moreArgs: LogArgument[]): void {
		this.getLogger().fatal(primaryMsg, ...moreArgs);
	}

	public ifTrace(primaryMsgFn: () => LogArgument, ...moreArgs: LogArgument[]): void {
		this.getLogger().ifTrace(primaryMsgFn, ...moreArgs);
	}

	public ifDebug(primaryMsgFn: () => LogArgument, ...moreArgs: LogArgument[]): void {
		this.getLogger().ifDebug(primaryMsgFn, ...moreArgs);
	}

	public ifInfo(primaryMsgFn: () => LogArgument, ...moreArgs: LogArgument[]): void {
		this.getLogger().ifInfo(primaryMsgFn, ...moreArgs);
	}

	public ifWarn(primaryMsgFn: () => LogArgument, ...moreArgs: LogArgument[]): void {
		this.getLogger().ifWarn(primaryMsgFn, ...moreArgs);
	}

	public ifError(primaryMsgFn: () => LogArgument, ...moreArgs: LogArgument[]): void {
		this.getLogger().ifError(primaryMsgFn, ...moreArgs);
	}

	public ifFatal(primaryMsgFn: () => LogArgument, ...moreArgs: LogArgument[]): void {
		this.getLogger().ifFatal(primaryMsgFn, ...moreArgs);
	}

	public isTrace(): boolean {
		return this.getLogger().isTrace();
	}

	public isDebug(): boolean {
		return this.getLogger().isDebug();
	}

	public isInfo(): boolean {
		return this.getLogger().isInfo();
	}

	public isWarn(): boolean {
		return this.getLogger().isWarn();
	}

	public isError(): boolean {
		return this.getLogger().isError();
	}

	public isFatal(): boolean {
		return this.getLogger().isFatal();
	}

	private getLogger(): Logger {
		const supplied: Context = this.contextFn();
		const current: Context = isDefined(supplied) ? supplied : GlobalContextHolder.getContext();

		if (this.context !== current || !isDefined(this.logger)) {
			this.context = current;
			this.logger = current.getObject("logger", this.key, this.label);
		}

		return this.logger;
	}

}

export default ContextLoggerImpl;
