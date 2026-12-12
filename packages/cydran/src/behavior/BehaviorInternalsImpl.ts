/*
 * Copyright (c) 2018-2026 The Cydran Team <https://cydran.io/>
 * SPDX-License-Identifier: MIT
 *
 * This file is part of Cydran and is licensed under the MIT License.
 * See the LICENSE file in the package root for details.
 */

import BehaviorInternals from "behavior/BehaviorInternals";
import Mediator from "mediator/Mediator";
import BehaviorDependencies from "behavior/BehaviorDependencies";
import Receiver from "message/Receiver";
import ReceiverImpl from "message/ReceiverImpl";
import Logger from "log/Logger";
import Machine from "machine/Machine";
import MachineState from "machine/MachineState";
import Behavior from "behavior/Behavior";
import stateMachineBuilder from "machine/StateMachineBuilder";
import { DOM_KEY, INTERNAL_CHANNEL_NAME, DigestionActions, OBJECT_ID, ToComponents, ToContexts } from "CydranConstants";
import { isComponentContainer } from "component/ComponentContainer";
import { requireNotNull, isDefined, requireValid, elementAsString, hasContents, defaulted, concat } from "util/Utils";
import SimpleMap from "interface/SimpleMap";
import Attributes from "component/Attributes";
import StringSet from "pattern/StringSet";
import StringSetImpl from "pattern/StringSetImpl";
import BehaviorTransitions from "behavior/BehaviorTransitions";
import BehaviorStates from "behavior/BehaviorStates";
import FieldValidations from "validator/FieldValidations";
import BehaviorAttributeConverters from "behavior/BehaviorAttributeConverters";
import AttributeParser from "validator/AttributeParser";
import AttributeParserImpl from "validator/AttributeParserImpl";
import { asIdentity } from "util/AsFunctions";
import { BehaviorError, ContextUnavailableError } from "error/Errors";
import InternalBehaviorFlags from "behavior/InternalBehaviorFlags";
import OnContinuation from "continuation/OnContinuation";
import DomUtils from "dom/DomUtils";
import { IdGenerator } from "util/IdGenerator";
import { Context, Nestable } from "context/Context";
import GlobalContextHolder from "context/GlobalContextHolder";
import AttributeParserConfig from "validator/AttributeParserConfig";
import AttributeParserConfigImpl from "validator/AttributeParserConfigImpl";
import ContextLoggerImpl from "log/ContextLoggerImpl";
import ComponentInternals from "component/ComponentInternals";
import DigestableSource from "behavior/DigestableSource";
import { MessagePayload, InstanceArgument, ModelValue } from "CydranTypes";

const CHANNEL_NAME: string = "channelName";
const MSG_NAME: string = "messageName";

class BehaviorInternalsImpl<M, E extends HTMLElement | Text, P> implements BehaviorInternals<M, E, P> {

	private logger: Logger;

	private loggerLabel: string;

	private machineState: MachineState<BehaviorInternals<M, E, P>>;

	private reducerFn?: (input: ModelValue) => M;

	private mediator: Mediator<M>;

	private domListeners: SimpleMap<unknown>;

	private id: string;

	private params: P;

	private receiver: Receiver;

	private dependencies: BehaviorDependencies;

	private parent: Behavior<M, E, P>;

	private flags: StringSet;

	private attributeParser: AttributeParser<P>;

	private attributeParserConfig: AttributeParserConfig<P>;

	private tagText: string;

	private defaultExpression: string;

	private context: Context;

	constructor(parent: Behavior<M, E, P>) {
		this.parent = requireNotNull(parent, "parent");
		this.reducerFn = asIdentity as (input: ModelValue) => M;
		this.machineState = BEHAVIOR_MACHINE.create(this) as unknown as MachineState<BehaviorInternals<M, E, P>>;
		this.flags = new StringSetImpl();
		this.attributeParser = new AttributeParserImpl<P>();
		this.attributeParserConfig = new AttributeParserConfigImpl<P>();
		this.tagText = "";
		this.defaultExpression = null;
		this.context = null;
		this.loggerLabel = null;
	}

	public send(
		propagation: ToContexts,
		channelName: string,
		messageName: string,
		payload?: MessagePayload,
		startFrom?: string
	): void {
		this.getMessagingContext().send(propagation, channelName, messageName, payload, startFrom);
	}

	public sendToComponents(
		propagation: ToComponents,
		channelName: string,
		messageName: string,
		payload?: MessagePayload,
		startFrom?: string
	): void {
		this.dependencies.parent.sendToComponents(propagation, channelName, messageName, payload, startFrom);
	}

	public getLogger(): Logger {
		return this.logger;
	}

	public isMutable(): boolean {
		return this.dependencies.mutable;
	}

	public setFlag(name: string): void {
		this.flags.add(name);
	}

	public setDefaultExpression(defaultExpression: string): void {
		this.defaultExpression = defaultExpression;
	}

	public isFlagged(name: string): boolean {
		return this.flags.contains(name);
	}

	public tell(name: string, payload?: MessagePayload): void {
		requireNotNull(name, "name");

		switch (name) {
			case DigestionActions.REQUEST_DIGESTION_SOURCES:
				this.parent.requestDigestionSources(payload as DigestableSource[]);
				break;

			case DigestionActions.REQUEST_CHILD_COMPONENTS:
				if (isComponentContainer(this.parent)) {
					this.parent.requestChildComponents(payload as Nestable[]);
				}
				break;

			// TODO - Replace with constant
			case "setContext":
				this.context = payload as Context;
				break;

			default:
				(BEHAVIOR_MACHINE as unknown as Machine<BehaviorInternals<M, E, P>>).submit(name, this.machineState, payload);
		}
	}

	public initialize(dependencies: BehaviorDependencies): void {
		this.dependencies = requireNotNull(dependencies, "dependencies");
		this.initFields();
		this.loggerLabel = defaulted(this.loggerLabel, `Behavior[${dependencies.behaviorPrefix}] ${this.id}`);
		this.createLogger();
		this.initParams();

		if (hasContents(this.dependencies.expression)) {
			if (this.isFlagged(InternalBehaviorFlags.EXPRESSION_DISALLOWED)) {
				throw new BehaviorError(`Behavior expression not allowed on ${dependencies.behaviorPrefix}.`);
			}
		} else {
			if (!isDefined(this.defaultExpression)) {
				throw new BehaviorError(
					`Behavior expression missing and no default is available on ${dependencies.behaviorPrefix}.`
				);
			}

			this.dependencies.expression = this.defaultExpression;
		}

		this.parent.onInit(dependencies);
		this.removeBehaviorAttribute();
	}

	private removeBehaviorAttribute(): void {
		if (this.dependencies.el.nodeType === Node.ELEMENT_NODE) {
			const behaviorPrefix: string = this.getBehaviorPrefix();
			(this.dependencies.el as HTMLElement).removeAttribute(behaviorPrefix);
		}
	}

	public mount(): void {
		this.bindDomListeners();
		this.parent.onMount();
	}

	public unmount(): void {
		this.unbindDomListeners();
		this.parent.onUnmount();
	}

	public remount(): void {
		this.bindDomListeners();
		this.parent.onRemount();
	}

	public digest(): void {
		// TODO - Implement
	}

	/**
	 * [message description]
	 * @param {string} channelName [description]
	 * @param {string} messageName [description]
	 * @param {any}    payload     [description]
	 */
	public message(channelName: string, messageName: string, payload?: MessagePayload): void {
		requireNotNull(channelName, CHANNEL_NAME);
		requireNotNull(messageName, MSG_NAME);
		const actualPayload: MessagePayload = payload === null || payload === undefined ? {} : payload;
		this.receiver.message(channelName, messageName, actualPayload);
	}

	public on(messageName: string): OnContinuation {
		requireNotNull(messageName, MSG_NAME);

		return {
			forChannel: (channelName: string) => {
				requireNotNull(channelName, CHANNEL_NAME);

				return {
					invoke: (name: string) => {
						this.receiver.on(messageName).forChannel(channelName).invoke(name);
					}
				};
			},
			invoke: (name: string) => {
				this.receiver.on(messageName).forChannel(INTERNAL_CHANNEL_NAME).invoke(name);
			}
		};
	}

	public getId(): string {
		return this.id;
	}

	public getParentId(): string {
		return this.dependencies.parent.getId();
	}

	public getModelFn(): () => unknown {
		return this.dependencies.parent.getModelFn();
	}

	public getValueFn(): () => unknown {
		return this.dependencies.parent.getItemFn();
	}

	public getExtractor(): Attributes {
		return this.dependencies.parent.getExtractor();
	}

	public getPrefix(): string {
		return this.dependencies.prefix;
	}

	/**
	 * Get the active context instance reference by id
	 * @return U
	 */
	public getObject<U>(id: string, instanceArguments?: InstanceArgument[]): U {
		requireValid(id, "id", OBJECT_ID);
		const argsToPass: unknown[] = concat([id], instanceArguments);
		const context: Context = this.getObjectContext();

		// eslint-disable-next-line prefer-spread
		return context.getObject.apply(context, argsToPass);
	}

	public bridge(name: string): void {
		requireNotNull(name, "name");

		const listener = (event: Event) => {
			this.message(DOM_KEY, name, event);
		};

		if (!this.domListeners[name]) {
			this.domListeners[name] = listener;

			if (this.isMounted()) {
				this.getEl().addEventListener(name, listener, false);
			}
		}
	}

	/**
	 * Get the associated {HTMLElement html element} of this behavior.
	 * @return {HTMLElement} [description]
	 */
	public getEl(): E {
		return this.dependencies.el as E;
	}

	public getContext(): Context {
		return this.context;
	}

	private getMessagingContext(): Context {
		const context: Context = this.getContext();

		if (!isDefined(context)) {
			throw new ContextUnavailableError("Context is not available for messaging.");
		}

		return context;
	}

	private getObjectContext(): Context {
		return defaulted(this.getContext(), GlobalContextHolder.getContext());
	}

	public getParams(): P {
		return this.params;
	}

	/**
	 * Gets the prefix for the behavior.
	 * @return the behavior prefix
	 */
	public getBehaviorPrefix(): string {
		return this.dependencies.behaviorPrefix;
	}

	public getExpression(): string {
		return this.dependencies.expression;
	}

	/**
	 * [mediate description]
	 * @param  {string}        expression [description]
	 * @return {Mediator}                   [description]
	 */
	public mediate<T>(expression: string, reducerFn?: (input: ModelValue) => T): Mediator<T> {
		requireNotNull(expression, "expression");
		return this.dependencies.parent.mediate(expression, reducerFn);
	}

	/**
	 * [getModel description]
	 * @return {any} [description]
	 */
	public getModel(): unknown {
		return this.dependencies.model;
	}

	/**
	 * [getTargetComponent description]
	 * @return {Component} [description]
	 */
	public getTargetComponent(): Nestable {
		return this.dependencies.parent.getComponent();
	}

	/**
	 * [getMediator description]
	 * @return {Mediator} [description]
	 */
	public getMediator(): Mediator<M> {
		if (!isDefined(this.mediator)) {
			this.mediator = this.mediate(this.getExpression(), this.reducerFn);
		}

		return this.mediator;
	}

	public sync(): void {
		if (this.dependencies) {
			this.dependencies.parent.sync();
		}
	}

	public setDefaults(defaults: P): void {
		this.attributeParserConfig.setDefaults(defaults);
	}

	public setValuelessDefaults(valuelessDefaults: SimpleMap<string>): void {
		this.attributeParserConfig.setValuelessDefaults(valuelessDefaults);
	}

	public setValidations(validations: FieldValidations<HTMLElement>): void {
		this.attributeParserConfig.setValidations(validations);
	}

	public setConverters(converters: BehaviorAttributeConverters): void {
		this.attributeParserConfig.setConverters(converters);
	}

	public setPrefixed(prefixed: boolean): void {
		this.attributeParserConfig.setPrefixed(prefixed);
	}

	public setLoggerName(name: string): void {
		requireNotNull(name, "name");
		this.loggerLabel = name;

		if (isDefined(this.id)) {
			this.createLogger();
		}
	}

	private createLogger(): void {
		this.logger = new ContextLoggerImpl(() => this.getLoggerContext(), `behavior-${this.id}`, this.loggerLabel);
	}

	private getLoggerContext(): Context {
		const parent: ComponentInternals = this.dependencies.parent;

		return isDefined(parent) ? parent.getContext() : null;
	}

	public setReducerFn(reducerFn: (input: ModelValue) => M): void {
		this.reducerFn = isDefined(reducerFn) ? reducerFn : (asIdentity as (input: ModelValue) => M);
	}

	public isValidated(): boolean {
		return this.dependencies.validated;
	}

	public isMounted(): boolean {
		return this.machineState.isState(BehaviorStates.MOUNTED);
	}

	public invoke(params?: unknown): void {
		this.dependencies.parent.invoke(this.getExpression(), params);
	}

	public notify(name: string, detail: unknown): void {
		this.notifyElement(name, detail, this.getEl() as HTMLElement);
	}

	public notifyElement(name: string, detail: unknown, element: HTMLElement): void {
		const event = DomUtils.getDocument().createEvent("CustomEvent");
		event.initCustomEvent(name, true, true, detail);
		element.dispatchEvent(event);
	}

	private initFields(): void {
		this.domListeners = {};
		this.params = null;
		this.id = IdGenerator.generate();
		this.receiver = new ReceiverImpl(this.parent);

		if (this.dependencies.el.nodeType === Node.ELEMENT_NODE && this.dependencies.validated) {
			this.tagText = elementAsString(this.dependencies.el as HTMLElement);
		}
	}

	private bindDomListeners(): void {
		for (const name of Object.keys(this.domListeners)) {
			this.getEl().addEventListener(name, this.domListeners[name] as EventListener, false);
		}
	}

	private unbindDomListeners(): void {
		for (const name of Object.keys(this.domListeners)) {
			this.getEl().removeEventListener(name, this.domListeners[name] as EventListener);
		}
	}

	private initParams(): void {
		this.params = this.attributeParser.parse(
			this.attributeParserConfig,
			this.getEl() as HTMLElement,
			this.getBehaviorPrefix(),
			this.dependencies.validated,
			this.tagText
		);

		if (Object.keys(this.params).length > 0) {
			this.logger.ifTrace(() => this.params);
		}
	}

}

const BEHAVIOR_MACHINE: Machine<BehaviorInternalsImpl<unknown, HTMLElement | Text, unknown>> = stateMachineBuilder<
	BehaviorInternalsImpl<unknown, HTMLElement | Text, unknown>
>(BehaviorStates.UNINITIALIZED)
	.withState(BehaviorStates.UNINITIALIZED, [])
	.withState(BehaviorStates.INITIALIZED, [])
	.withState(BehaviorStates.READY, [])
	.withState(BehaviorStates.MOUNTED, [])
	.withState(BehaviorStates.UNMOUNTED, [])
	.withTransition(BehaviorStates.UNINITIALIZED, BehaviorTransitions.INIT, BehaviorStates.READY, [
		BehaviorInternalsImpl.prototype.initialize
	])
	.withTransition(BehaviorStates.READY, BehaviorTransitions.MOUNT, BehaviorStates.MOUNTED, [
		BehaviorInternalsImpl.prototype.mount
	])
	.withTransition(BehaviorStates.MOUNTED, BehaviorTransitions.UNMOUNT, BehaviorStates.UNMOUNTED, [
		BehaviorInternalsImpl.prototype.unmount
	])
	.withTransition(BehaviorStates.UNMOUNTED, BehaviorTransitions.MOUNT, BehaviorStates.MOUNTED, [
		BehaviorInternalsImpl.prototype.remount
	])
	.build();

export default BehaviorInternalsImpl;
