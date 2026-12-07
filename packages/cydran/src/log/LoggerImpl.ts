/*
 * Copyright (c) 2018-2026 The Cydran Team <https://cydran.io/>
 * SPDX-License-Identifier: MIT
 *
 * This file is part of Cydran and is licensed under the MIT License.
 * See the LICENSE file in the package root for details.
 */

import Level from "log/Level";
import Logger from "log/Logger";
import { Appender } from "log/appender/Appender";
import AdvancedMap from "pattern/AdvancedMap";
import AdvancedMapImpl from "pattern/AdvancedMapImpl";
import PropertyFallbackAccess from "properties/PropertyFallbackAccess";
import { isDefined, requireNotNull } from "util/Utils";
import TraceLevelStrategyImpl from "log/strategy/TraceLevelStrategyImpl";
import DebugLevelStrategyImpl from "log/strategy/DebugLevelStrategyImpl";
import InfoLevelStrategyImpl from "log/strategy/InfoLevelStrategyImpl";
import WarnLevelStrategyImpl from "log/strategy/WarnLevelStrategyImpl";
import ErrorLevelStrategyImpl from "log/strategy/ErrorLevelStrategyImpl";
import FatalLevelStrategyImpl from "log/strategy/FatalLevelStrategyImpl";
import DisabledLevelStrategyImpl from "log/strategy/DisabledLevelStrategyImpl";
import { Context } from "context/Context";
import { LevelStrategy } from "log/strategy/LevelStrategy";
import { LogArgument } from "CydranTypes";

const STRATEGIES: AdvancedMap<LevelStrategy> = new AdvancedMapImpl<LevelStrategy>();
STRATEGIES.put(Level.TRACE.toUpperCase(), new TraceLevelStrategyImpl());
STRATEGIES.put(Level.DEBUG.toUpperCase(), new DebugLevelStrategyImpl());
STRATEGIES.put(Level.INFO.toUpperCase(), new InfoLevelStrategyImpl());
STRATEGIES.put(Level.WARN.toUpperCase(), new WarnLevelStrategyImpl());
STRATEGIES.put(Level.ERROR.toUpperCase(), new ErrorLevelStrategyImpl());
STRATEGIES.put(Level.FATAL.toUpperCase(), new FatalLevelStrategyImpl());
STRATEGIES.put(Level.DISABLED.toUpperCase(), new DisabledLevelStrategyImpl());

const LOGGER_NAME_PREFIX = "cydran.logging";

class LoggerImpl implements Logger {

	private context: Context;

	private key: string;

	private label: string;

	private propertyAccess: PropertyFallbackAccess;

	private appenders: Appender[];

	private strategy: LevelStrategy;

	private allowSuppression: boolean;

	constructor(context: Context, key: string, label: string, propertyAccess: PropertyFallbackAccess) {
		this.context = requireNotNull(context, "context");
		this.key = requireNotNull(key, "key");
		this.label = label ?? this.key;
		this.propertyAccess = requireNotNull(propertyAccess, "propertyAccess");
		this.allowSuppression = false;
		const contextNameSegment = context.isRoot() ? "" : "." + context.getFullName();
		const propertyPrefix: string = LOGGER_NAME_PREFIX + contextNameSegment + "." + this.key + ".";

		this.initObservation(
			propertyPrefix,
			"allow-suppress-default-appender",
			this.updateAllowSuppressDefaultAppender,
			"onAllowSuppressDefaultAppenderChange"
		);
		this.initObservation(propertyPrefix, "appenders", this.updateAppenders, "onAppendersChange");
		this.initObservation(propertyPrefix, "level", this.updateStrategy, "onLevelChange");
	}

	public getKey(): string {
		return this.key;
	}

	public getLabel(): string {
		return this.label;
	}

	public trace(primaryMsg: string, ...moreArgs: LogArgument[]): void {
		this.strategy.trace(this.label, this.appenders, primaryMsg, moreArgs);
	}

	public ifTrace(primaryMsgFn: () => string, ...moreArgs: LogArgument[]): void {
		this.strategy.ifTrace(this.label, this.appenders, primaryMsgFn, moreArgs);
	}

	public debug(primaryMsg: string, ...moreArgs: LogArgument[]): void {
		this.strategy.debug(this.label, this.appenders, primaryMsg, moreArgs);
	}

	public ifDebug(primaryMsgFn: () => string, ...moreArgs: LogArgument[]): void {
		this.strategy.ifDebug(this.label, this.appenders, primaryMsgFn, moreArgs);
	}

	public info(primaryMsg: string, ...moreArgs: LogArgument[]): void {
		this.strategy.info(this.label, this.appenders, primaryMsg, moreArgs);
	}

	public ifInfo(primaryMsgFn: () => string, ...moreArgs: LogArgument[]): void {
		this.strategy.ifInfo(this.label, this.appenders, primaryMsgFn, moreArgs);
	}

	public warn(primaryMsg: string, ...moreArgs: LogArgument[]): void {
		this.strategy.warn(this.label, this.appenders, primaryMsg, moreArgs);
	}

	public ifWarn(primaryMsgFn: () => string, ...moreArgs: LogArgument[]): void {
		this.strategy.ifWarn(this.label, this.appenders, primaryMsgFn, moreArgs);
	}

	public error(primaryMsg: string, ...moreArgs: LogArgument[]): void {
		this.strategy.error(this.label, this.appenders, primaryMsg, moreArgs);
	}

	public ifError(primaryMsgFn: () => string, ...moreArgs: LogArgument[]): void {
		this.strategy.ifError(this.label, this.appenders, primaryMsgFn, moreArgs);
	}

	public fatal(primaryMsg: string, ...moreArgs: LogArgument[]): void {
		this.strategy.fatal(this.label, this.appenders, primaryMsg, moreArgs);
	}

	public ifFatal(primaryMsgFn: () => string, ...moreArgs: LogArgument[]): void {
		this.strategy.ifFatal(this.label, this.appenders, primaryMsgFn, moreArgs);
	}

	public isTrace(): boolean {
		return this.strategy.isTrace();
	}

	public isDebug(): boolean {
		return this.strategy.isDebug();
	}

	public isInfo(): boolean {
		return this.strategy.isInfo();
	}

	public isWarn(): boolean {
		return this.strategy.isWarn();
	}

	public isError(): boolean {
		return this.strategy.isError();
	}

	public isFatal(): boolean {
		return this.strategy.isFatal();
	}

	public getLevel(): string {
		return this.strategy.getLevel();
	}

	private initObservation<T>(prefix: string, key: string, updateMethod: (value: T) => void, callbackName: string): void {
		const preferred: string = prefix + key;
		this.propertyAccess.subscribe(this, callbackName, preferred, "cydran.logging");
		const value: T = this.propertyAccess.get<T>(preferred);
		updateMethod.call(this, value);
	}

	private onLevelChange(key: string, value: string): void {
		if (!isDefined(value)) {
			return;
		}

		this.updateStrategy(value);
		this.ifDebug(() => `level set to: ${value}`);
	}

	private updateStrategy(value: string): void {
		const level: string = value.toUpperCase();

		if (STRATEGIES.has(level)) {
			this.strategy = STRATEGIES.get(level);
		} else {
			this.ifDebug(() => `unknown level: ${level}`);
		}
	}

	private onAppendersChange(key: string, value: string): void {
		if (!isDefined(value)) {
			return;
		}

		this.updateAppenders(value);
		this.ifDebug(() => `Appenders set to: ${value}`);
	}

	private onAllowSuppressDefaultAppenderChange(key: string, value: boolean): void {
		if (!isDefined(value)) {
			return;
		}

		this.updateAllowSuppressDefaultAppender(value);
		this.ifDebug(() => `allow-suppress-default-appender set to: ${value}`);
	}

	private updateAllowSuppressDefaultAppender(allowSuppression: boolean): void {
		this.allowSuppression = allowSuppression;
	}

	private updateAppenders(appenderIds: string): void {
		const ids: string[] = !isDefined(appenderIds)
			? []
			: appenderIds
					.split(",")
					.map((id) => id.trim())
					.filter((value) => value.trim().length > 0);

		if (!ids.includes("consoleAppender") && !this.allowSuppression) {
			ids.push("consoleAppender");
		}

		this.appenders = ids.map((id: string) => this.context.getObject(id));
	}

}

export default LoggerImpl;
