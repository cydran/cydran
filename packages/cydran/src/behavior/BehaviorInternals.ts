/*
 * Copyright (c) 2018-2026 The Cydran Team <https://cydran.io/>
 * SPDX-License-Identifier: MIT
 *
 * This file is part of Cydran and is licensed under the MIT License.
 * See the LICENSE file in the package root for details.
 */

import Tellable from "interface/ables/Tellable";
import BehaviorDependencies from "behavior/BehaviorDependencies";
import Mediator from "mediator/Mediator";
import Logger from "log/Logger";
import Attributes from "component/Attributes";
import FieldValidations from "validator/FieldValidations";
import BehaviorAttributeConverters from "behavior/BehaviorAttributeConverters";
import SimpleMap from "interface/SimpleMap";
import OnContinuation from "continuation/OnContinuation";
import Sendable from "interface/ables/Sendable";
import { Context, Nestable } from "context/Context";
import Receivable from "interface/ables/Receivable";
import { InstanceArgument, MessagePayload, ModelValue } from "CydranTypes";
import { ToComponents } from "CydranConstants";

interface BehaviorInternals<M, E extends HTMLElement | Text, P> extends Tellable, Sendable, Receivable {

	getLogger(): Logger;

	setLoggerName(name: string): void;

	initialize(dependencies: BehaviorDependencies): void;

	mount(): void;

	unmount(): void;

	digest(): void;

	getId(): string;

	getParentId(): string;

	getObject<U>(id: string, instanceArguments?: InstanceArgument[]): U;

	getContext(): Context;

	on(messageName: string): OnContinuation;

	/**
	 * Sends a message over the component hierarchy, relative to this component (a behavior's: its component).
	 * @throws IllegalArgumentError if startFrom is given: component scopes have no path to start from
	 */
	sendToComponents(
		propagation: ToComponents,
		channelName: string,
		messageName: string,
		payload?: MessagePayload,
		startFrom?: string
	): void;

	bridge(name: string): void;

	isMounted(): boolean;

	getEl(): E;

	getParams(): P;

	getBehaviorPrefix(): string;

	getExpression(): string;

	getExtractor(): Attributes;

	getPrefix(): string;

	getModelFn(): () => unknown;

	getValueFn(): () => unknown;

	mediate<T>(expression: string, reducerFn?: (input: ModelValue) => T): Mediator<T>;

	notify(name: string, detail: unknown): void;

	notifyElement(name: string, detail: unknown, element: HTMLElement): void;

	getModel(): unknown;

	getTargetComponent(): Nestable;

	getMediator(): Mediator<M>;

	sync(fn?: (...syncArguments: unknown[]) => void, args?: unknown[]): void;

	invoke(params?: unknown): void;

	isMutable(): boolean;

	isValidated(): boolean;

	setFlag(name: string): void;

	isFlagged(name: string): boolean;

	setDefaults(defaults: P): void;

	setValuelessDefaults(valuelessDefaults: SimpleMap<string>): void;

	setDefaultExpression(defaultExpression: string): void;

	setValidations(validations: FieldValidations<HTMLElement>): void;

	setConverters(converters: BehaviorAttributeConverters): void;

	setPrefixed(prefixed: boolean): void;

	setReducerFn(reducerFn: (input: ModelValue) => M): void;

}

export default BehaviorInternals;
