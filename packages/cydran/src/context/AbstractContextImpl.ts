/*
 * Copyright (c) 2018-2026 The Cydran Team <https://cydran.io/>
 * SPDX-License-Identifier: MIT
 *
 * This file is part of Cydran and is licensed under the MIT License.
 * See the LICENSE file in the package root for details.
 */

import ArgumentsResolvers from "argument/ArgumentsResolvers";
import ArgumentsResolversImpl from "argument/ArgumentsResolversImpl";
import ConstantArgumentResolver from "argument/resolver/ConstantArgumentResolver";
import ImplicitConfigurationArgumentResolver from "argument/resolver/ImplicitConfigurationArgumentResolver";
import Component from "component/Component";
import ComponentOptions from "component/ComponentOptions";
import { Context, InternalContext, Registry } from "context/Context";
import Type from "interface/Type";
import { MutableProperties } from "properties/Property";
import Scope from "scope/Scope";
import { defaulted, isDefined, requireNotNull, requireValid } from "util/Utils";
import ObjectPathResolver from "context/ObjectPathResolver";
import ObjectPathResolverImpl from "context/ObjectPathResolverImpl";
import Broker from "message/Broker";
import BrokerImpl from "message/BrokerImpl";
import MessageCallback from "message/MessageCallback";
import LoggerImpl from "log/LoggerImpl";
import ContextArgumentResolver from "argument/resolver/ContextArgumentResolver";
import ArgumentArgumentResolver from "argument/resolver/ArgumentArgumentResolver";
import PropertyFallbackAccessArgumentResolver from "argument/resolver/PropertyFallbackAccessArgumentResolver";
import argumentsBuilder from "function/argumentsBuilder";
import { CONTEXT_NAME, REQUESTABLE_OBJECT_PATH, ToContexts } from "CydranConstants";
import ContextPathResolver from "context/ContextPathResolver";
import ContextPathResolverImpl from "context/ContextPathResolverImpl";
import ConsoleAppender from "log/appender/ConsoleAppender";
import { CallBackThisObject, ConstructorArgument, MessagePayload, InstanceArgument } from "CydranTypes";

abstract class AbstractContextImpl<C extends Context> implements InternalContext {

	private name: string;

	private properties: MutableProperties;

	private registry: Registry;

	private scope: Scope;

	private objectPathResolver: ObjectPathResolver;

	private contextPathResolver: ContextPathResolver;

	private broker: Broker;

	private obscuredParent: Context;

	constructor(name: string, parent?: Context) {
		this.objectPathResolver = new ObjectPathResolverImpl();
		this.contextPathResolver = new ContextPathResolverImpl();
		this.name = requireValid(name, "name", CONTEXT_NAME);
		this.obscuredParent = parent;
		this.properties = this.createProperties(this.obscuredParent);
		this.registry = this.createRegistry(this.obscuredParent);
		this.scope = this.createScope(this.obscuredParent);
		this.broker = new BrokerImpl();
		this.commonInit();
	}

	public addListener(thisObject: CallBackThisObject, callback: MessageCallback): void {
		this.broker.addListener(thisObject, callback);
	}

	public removeListener(thisObject: CallBackThisObject, callback: MessageCallback): void {
		this.broker.removeListener(thisObject, callback);
	}

	public abstract getRoot(): Context;

	public abstract isRoot(): boolean;

	public abstract promote(id: string, overrideId?: string): Context;

	public abstract addPreInitializer(thisObject: CallBackThisObject, callback: (context?: Context) => void): void;

	public abstract addInitializer(thisObject: CallBackThisObject, callback: (context?: Context) => void): void;

	public abstract addDisposer(thisObject: CallBackThisObject, callback: (context?: Context) => void): void;

	public send(
		propagation: ToContexts,
		channelName: string,
		messageName: string,
		payload?: MessagePayload,
		startFrom?: string
	): void {
		requireNotNull(propagation, "propagation");
		requireNotNull(channelName, "channelName");
		requireNotNull(messageName, "messageName");

		const targetContext: AbstractContextImpl<C> = isDefined(startFrom)
			? (this.contextPathResolver.resolve(this, startFrom) as unknown as AbstractContextImpl<C>)
			: this;

		switch (propagation) {
			case ToContexts.GLOBALLY:
				targetContext.getRoot().message(channelName, messageName, payload);
				targetContext.getRoot().send(ToContexts.DESCENDANTS, channelName, messageName, payload);
				break;

			case ToContexts.CONTEXT:
				targetContext.message(channelName, messageName, payload);
				break;

			case ToContexts.DESCENDANTS:
				targetContext.sendToDescendants(channelName, messageName, payload);
				break;

			case ToContexts.IMMEDIATE_CHILDREN:
				targetContext.sendToImmediateChildren(channelName, messageName, payload);
				break;

			case ToContexts.PARENT:
				targetContext.getParent().message(channelName, messageName, payload);
				break;

			case ToContexts.PARENTS:
				targetContext.sendToParents(channelName, messageName, payload);
				break;

			case ToContexts.ROOT:
				targetContext.getRoot().message(channelName, messageName, payload);
				break;

			default:
				throw new Error("Unsupported propagation: " + propagation);
		}
	}

	public sendToParents(channelName: string, messageName: string, payload?: MessagePayload): void {
		let current: Context = this.getParent();

		while (!current.isRoot()) {
			current.message(channelName, messageName, payload);
			current = current.getParent();
		}

		this.getRoot().message(channelName, messageName, payload);
	}

	public abstract sendToImmediateChildren(channelName: string, messageName: string, payload?: MessagePayload): void;

	public abstract sendToDescendants(channelName: string, messageName: string, payload?: MessagePayload): void;

	public message(channelName: string, messageName: string, payload?: MessagePayload): void {
		requireNotNull(channelName, "channelName");
		requireNotNull(messageName, "messageName");
		this.getBroker().send(channelName, messageName, payload);
	}

	public abstract $release(): void;

	public configure(callback: (context: Context) => void, thisObject: CallBackThisObject): Context {
		requireNotNull(callback, "callback");
		callback.call(defaulted(thisObject, {}), this);

		return this;
	}

	public abstract getChild(name: string): Context;

	public abstract hasChild(name: string): boolean;

	public abstract addChild(name: string, initializer?: (context: Context) => void): Context;

	public abstract removeChild(name: string): Context;

	public getObject<T>(path: string, ...instanceArguments: InstanceArgument[]): T {
		requireValid(path, "path", REQUESTABLE_OBJECT_PATH);

		return this.objectPathResolver.resolve<T>(this, path, instanceArguments);
	}

	// TODO - Determine if this can be removed
	public getLocalObject<T>(id: string): T {
		return this.getRegistry().getLocalObject(id, [], this);
	}

	public hasRegistration(id: string): boolean {
		return this.getRegistry().hasRegistration(id);
	}

	public getProperties(): MutableProperties {
		return this.properties;
	}

	public getRegistry(): Registry {
		return this.registry;
	}

	public getScope(): Scope {
		return this.scope;
	}

	public getName(): string {
		return this.name;
	}

	public abstract getFullName(): string;

	public registerImplicit(id: string, template: string, options?: ComponentOptions): Context {
		const resolvers: ArgumentsResolversImpl = new ArgumentsResolversImpl();
		resolvers.add(new ConstantArgumentResolver(template));
		resolvers.add(new ImplicitConfigurationArgumentResolver(options));
		this.registerPrototype(id, Component, resolvers);

		return this;
	}

	public registerConstant<T>(id: string, instance: T): Context {
		this.getRegistry().registerConstant(id, instance);

		return this;
	}

	public registerPrototype<T>(
		id: string,
		classInstance: Type<T>,
		resolvers?: ArgumentsResolvers,
		localResolution?: boolean
	): Context {
		this.getRegistry().registerPrototype(id, classInstance, resolvers, localResolution);

		return this;
	}

	public registerPrototypeWithFactory<T>(
		id: string,
		factoryFn: (argumentValues: ConstructorArgument[]) => T,
		resolvers?: ArgumentsResolvers,
		localResolution?: boolean
	): Context {
		this.getRegistry().registerPrototypeWithFactory(id, factoryFn, resolvers, localResolution);

		return this;
	}

	public registerSingleton<T>(
		id: string,
		classInstance: Type<T>,
		resolvers?: ArgumentsResolvers,
		localResolution?: boolean
	): Context {
		this.getRegistry().registerSingleton(id, classInstance, resolvers, localResolution);

		return this;
	}

	public registerSingletonWithFactory<T>(
		id: string,
		factoryFn: (argumentValues: ConstructorArgument[]) => T,
		resolvers?: ArgumentsResolvers,
		localResolution?: boolean
	): Context {
		this.getRegistry().registerSingletonWithFactory(id, factoryFn, resolvers, localResolution);

		return this;
	}

	// eslint-disable-next-line @typescript-eslint/no-unused-vars
	public tell(name: string, payload?: MessagePayload): void {
		// Intentionally do nothing
	}

	public abstract getParent(): Context;

	protected abstract forParent(fn: (parent: Context) => void): void;

	protected abstract forChildren(fn: (child: C) => void): void;

	protected abstract createProperties(parent: Context): MutableProperties;

	protected abstract createRegistry(parent: Context): Registry;

	protected abstract createScope(parent: Context): Scope;

	protected getBroker(): Broker {
		return this.broker;
	}

	private commonInit(): void {
		this.getRegistry().registerSingleton("consoleAppender", ConsoleAppender, argumentsBuilder().withInstanceId().build());
		const loggerResolvers: ArgumentsResolversImpl = new ArgumentsResolversImpl();
		loggerResolvers.add(new ContextArgumentResolver());
		loggerResolvers.add(new ArgumentArgumentResolver(0));
		loggerResolvers.add(new ArgumentArgumentResolver(1));
		loggerResolvers.add(new PropertyFallbackAccessArgumentResolver());
		this.getRegistry().registerPrototype("logger", LoggerImpl, loggerResolvers, true);
	}

}

export default AbstractContextImpl;
