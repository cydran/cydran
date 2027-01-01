/*
 * Copyright (c) 2018-2027 The Cydran Team <https://cydran.io/>
 * SPDX-License-Identifier: MIT
 *
 * This file is part of Cydran and is licensed under the MIT License.
 * See the LICENSE file in the package root for details.
 */

import AdvancedMap from "pattern/AdvancedMap";
import AdvancedMapImpl from "pattern/AdvancedMapImpl";
import Attributes from "component/Attributes";
import AttributesImpl from "component/AttributesImpl";
import { isDefaultHook } from "component/DefaultHooks";
import Behavior from "behavior/Behavior";
import DigestableSource from "behavior/DigestableSource";
import Behaviors from "behavior/Behaviors";
import BehaviorsImpl from "behavior/BehaviorsImpl";
import ComponentStates from "component/ComponentStates";
import ComponentTransitions from "component/ComponentTransitions";
import DEFAULT_COMPONENT_OPTIONS from "component/DefaultComponentOptions";
import Digester from "digest/Digester";
import DigestionCandidateConsumer from "digest/DigestionCandidateConsumer";
import ElementOperations from "component/ElementOperations";
import ElementOperationsImpl from "component/ElementOperationsImpl";
import Getter from "mediator/Getter";
import IdentityRendererImpl from "component/renderer/IdentityRendererImpl";
import InternalComponentOptions from "component/InternalComponentOptions";
import Logger from "log/Logger";
import Machine from "machine/Machine";
import MachineState from "machine/MachineState";
import Mediator from "mediator/Mediator";
import MediatorImpl from "mediator/MediatorImpl";
import ReceiverImpl from "message/ReceiverImpl";
import Region from "component/Region";
import Renderer from "component/Renderer";
import Scope from "scope/Scope";
import ScopeImpl from "scope/ScopeImpl";
import SimpleMap from "interface/SimpleMap";
import { asIdentity } from "util/AsFunctions";
import StringRendererImpl from "component/renderer/StringRendererImpl";
import Tellable from "interface/ables/Tellable";
import stateMachineBuilder from "machine/StateMachineBuilder";
import ComponentInternals from "component/ComponentInternals";
import ComponentHolder from "component/ComponentHolder";
import {
	Events,
	TagNames,
	DigestionActions,
	JSType,
	CYDRAN_CHANNEL,
	INTERNAL_CHANNEL_NAME,
	DEFAULT_CLONE_DEPTH,
	DEFAULT_EQUALS_DEPTH,
	ANONYMOUS_REGION_PREFIX,
	PropertyKeys,
	FORM_KEY,
	REGION_NAME,
	ToComponents,
	ToContexts,
	SERIES_NAME
} from "CydranConstants";
import emptyObject from "function/emptyObject";
import {
	UnknownRegionError,
	TemplateError,
	UnknownElementError,
	SetComponentError,
	ValidationError,
	ContextUnavailableError,
	IllegalArgumentError
} from "error/Errors";
import AnonymousParentNestable from "stage/AnonymousParentNestable";
import {
	isDefined,
	requireNotNull,
	merge,
	equals,
	clone,
	extractClassName,
	defaulted,
	requireValid,
	concat,
	exactlyOneDefined,
	resolveNamedMethod
} from "util/Utils";
import MediatorTransitions from "mediator/MediatorTransitions";
import InternalBehaviorFlags from "behavior/InternalBehaviorFlags";
import FormOperations from "component/FormOperations";
import FormOperationsImpl from "component/FormOperationsImpl";
import MultipleFormOperationsImpl from "component/MultipleFormOperationsImpl";
import { FilterBuilder } from "filter/Filter";
import FilterBuilderImpl from "filter/FilterBuilderImpl";
import Watcher from "digest/Watcher";
import WatcherImpl from "digest/WatcherImpl";
import Invoker from "mediator/Invoker";
import ActionContinuationImpl from "continuation/ActionContinuationImpl";
import Intervals from "interval/Intervals";
import IntervalsImpl from "interval/IntervalsImpl";
import { IdGenerator } from "util/IdGenerator";
import { ActionContinuation, Context, Nestable, SeriesOperations } from "context/Context";
import DomWalker from "component/DomWalker";
import GlobalContextHolder from "context/GlobalContextHolder";
import ContextLoggerImpl from "log/ContextLoggerImpl";
import Series from "component/Series";
import SeriesOperationsImpl from "component/SeriesOperationsImpl";
import { bothPresentButDifferent } from "util/NestableUtils";
import { CallBackThisObject, MessagePayload, InstanceArgument, ModelValue } from "CydranTypes";

const VALID_PREFIX_REGEX: RegExp = /^([a-z]+-)*[a-z]+$/;

/** A mediator of a component and the reducer it was created for. */
interface SharedMediator {

	reducerFn: (input: ModelValue) => unknown;

	mediator: MediatorImpl<unknown>;

}

class ComponentInternalsImpl implements ComponentInternals, Tellable {

	private id: string;

	private component: Nestable;

	private logger: Logger;

	private el: HTMLElement;

	private parent: Nestable;

	private holder: ComponentHolder | null;

	private receiver: ReceiverImpl;

	private scope: ScopeImpl;

	private options: InternalComponentOptions;

	private renderer: Renderer;

	private machineState: MachineState<ComponentInternalsImpl>;

	private behaviors: Behaviors;

	private mediators: MediatorImpl<unknown>[];

	/** The mediators by trimmed expression, each with the reducer it was created for, so a repeat shares one. */
	private mediatorsByExpression: AdvancedMap<SharedMediator[]>;

	/** Whether the mediators have been told MOUNT and not yet UNMOUNT, so a new one must be mounted at once. */
	private mediatorsMounted: boolean;

	private propagatingBehaviors: Behavior<unknown, HTMLElement | Text, unknown>[];

	private namedElements: SimpleMap<HTMLElement>;

	private namedForms: SimpleMap<HTMLFormElement>;

	private forms: HTMLFormElement[];

	private modelFn: () => unknown;

	private itemFn: () => unknown;

	private itemLookupFn: () => unknown;

	private externalItemLookup: boolean;

	private digester: Digester;

	private anonymousRegionNameIndex: number;

	private extractor: Attributes;

	private cloneDepth: number;

	private equalsDepth: number;

	private maxEvaluations: number;

	private regionMap: AdvancedMap<Region>;

	private seriesMap: AdvancedMap<Series>;

	private validated: boolean;

	private template: string | HTMLElement | Renderer;

	private invoker: Invoker;

	private intervals: Intervals;

	private context: Context;

	private parentContext: Context;

	private ready: boolean;

	constructor(component: Nestable, template: string | HTMLElement | Renderer, options: InternalComponentOptions) {
		this.ready = false;
		this.template = requireNotNull(template, TagNames.TEMPLATE);
		this.component = requireNotNull(component, "component");
		this.context = null as unknown as Context;
		this.options = options;
		this.itemFn = () => this.getData();
		this.machineState = COMPONENT_MACHINE.create(this);
		this.holder = null;
	}

	public getStyles(): string {
		return defaulted(this.options.styles, "");
	}

	public sendToContext(channelName: string, messageName: string, payload?: MessagePayload): void {
		this.getMessagingContext().message(channelName, messageName, payload);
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
		requireNotNull(propagation, "propagation");
		requireNotNull(channelName, "channelName");
		requireNotNull(messageName, "messageName");

		if (isDefined(startFrom)) {
			throw new IllegalArgumentError(`startFrom is not supported with ToComponents.${propagation}`);
		}

		const targets: Nestable[] = this.findComponents(propagation);

		for (const target of targets) {
			target.$c().send(messageName, payload).onChannel(channelName).toSelf();
		}
	}

	public isMounted(): boolean {
		return this.machineState.isState(ComponentStates.MOUNTED);
	}

	public getParent(): Nestable {
		return this.parent;
	}

	public bootstrap(): void {
		this.options = merge([DEFAULT_COMPONENT_OPTIONS, { name: this.component.constructor.name }, this.options], {
			metadata: (existingValue: unknown, newValue: unknown) => merge([existingValue, newValue])
		});
		this.options.prefix = this.options.prefix.toLowerCase();

		if (!VALID_PREFIX_REGEX.test(this.options.prefix)) {
			throw new ValidationError(
				"Invalid prefix defined in options.  Prefix values must only contain letters and single dashes."
			);
		}

		this.id = IdGenerator.generate();
		this.logger = new ContextLoggerImpl(
			() => this.getContext(),
			`component-${this.id}`,
			`Component[${this.getName()}] ${this.id}`
		);

		if (!isDefined(this.options.name) || this.options.name.trim().length === 0) {
			this.options.name = extractClassName(this.component);
		}

		this.initFields();
		this.initScopeFunctions();
		this.initRenderer();
		this.render();
		this.validateEl();
	}

	public isValidated(): boolean {
		return this.validated;
	}

	public initialize(): void {
		this.validated = this.getContext().getProperties().isTruthy(PropertyKeys.CYDRAN_STRICT_ENABLED);
		const configuredCloneDepth: number = this.getContext().getProperties().get(PropertyKeys.CYDRAN_CLONE_MAX_EVALUATIONS);
		const configuredEqualsDepth: number = this.getContext().getProperties().get(PropertyKeys.CYDRAN_EQUALS_MAX_EVALUATIONS);
		this.maxEvaluations = this.getContext().getProperties().get(PropertyKeys.CYDRAN_DIGEST_MAX_EVALUATIONS);
		this.cloneDepth = isDefined(configuredCloneDepth) ? configuredCloneDepth : DEFAULT_CLONE_DEPTH;
		this.equalsDepth = isDefined(configuredEqualsDepth) ? configuredEqualsDepth : DEFAULT_EQUALS_DEPTH;
		const parentScope: ScopeImpl = new ScopeImpl();
		parentScope.setParent(this.getContext().getScope() as ScopeImpl);
		this.scope.setParent(parentScope);
		this.initScopeFunctions();
		this.invoker = new Invoker(this.scope);
		this.getContext().addListener(this.receiver, this.receiver.message);
		this.digester = this.getContext().getObject(
			"cydranDigester",
			this,
			this.id,
			extractClassName(this.component),
			this.maxEvaluations
		);
		this.init();
	}

	public init(): void {
		if (isDefined(this.options.parent)) {
			this.setParent(this.options.parent);
		}
	}

	public hasMetadata(name: string): boolean {
		return this.getMetadata(name) ? true : false;
	}

	public getMetadata(name: string): unknown {
		requireNotNull(name, "name");

		return this.options.metadata[name];
	}

	public hasRegion(name: string): boolean {
		requireValid(name, "name", REGION_NAME);

		return this.regionMap.has(name);
	}

	public hasSeries(name: string): boolean {
		requireValid(name, "name", SERIES_NAME);

		return this.seriesMap.has(name);
	}

	public sync(): void {
		if (this.isMounted()) {
			this.digest();
		}
	}

	public digest(): void {
		this.digester.digest();
	}

	public onMount(): void {
		const walker: DomWalker<ComponentInternals> = this.getObject("cydran:domWalker");
		walker.walk(this.el, this);
		this.behaviors.setContext(this.getContext());
		this.tellBehaviors(ComponentTransitions.MOUNT);
		this.tellMediators(MediatorTransitions.MOUNT);
		this.mediatorsMounted = true;
		this.ready = true;
		this.component.onMount();

		if (this.definesOnMount()) {
			this.digest();
		}

		this.intervals.enable();
	}

	public onUnmount(): void {
		this.behaviors.setContext(null);
		this.component.onUnmount();
		this.tellBehaviors(ComponentTransitions.UNMOUNT);
		this.tellMediators(MediatorTransitions.UNMOUNT);
		this.mediatorsMounted = false;
		this.intervals.disable();
	}

	public onRemount(): void {
		this.behaviors.setContext(this.getContext());
		this.tellBehaviors(ComponentTransitions.MOUNT);
		this.tellMediators(MediatorTransitions.MOUNT);
		this.mediatorsMounted = true;
		this.component.onRemount();
		this.digest();
		this.intervals.enable();
	}

	public evaluate<T>(expression: string): T {
		return new Getter<T>(expression, this.logger).get(this.getScope() as ScopeImpl) as T;
	}

	public getChild<N extends Nestable>(name: string): N | null {
		requireValid(name, "name", REGION_NAME);

		return this.hasRegion(name) ? this.getRegion(name).getComponent() : null;
	}

	public setChild(name: string, component: Nestable | null): void {
		requireValid(name, "name", REGION_NAME);

		if (!this.hasRegion(name)) {
			throw new UnknownRegionError(`Region "${name}" is unknown and must be declared in component template.`);
		}

		const hasComponent: boolean = this.getRegion(name).hasComponent();
		const childAdded: boolean = !!(component !== null && !hasComponent);
		const childRemoved: boolean = !!(component === null && hasComponent);
		this.messageEventIf(childAdded, Events.BEFORE_CHILD_ADDED, { name: name });
		this.messageEventIf(childRemoved, Events.BEFORE_CHILD_REMOVED, { name: name });
		this.message(CYDRAN_CHANNEL, Events.BEFORE_CHILD_CHANGED, { name: name });
		this.getRegion(name).setComponent(component);
		this.message(CYDRAN_CHANNEL, Events.AFTER_CHILD_CHANGED, { name: name });
		this.messageEventIf(childAdded, Events.AFTER_CHILD_ADDED, { name: name });
		this.messageEventIf(childRemoved, Events.AFTER_CHILD_REMOVED, { name: name });
		this.messageSubordinates(CYDRAN_CHANNEL, Events.COMPONENT_NESTING_CHANGED);
	}

	public setByObjectId(name: string, componentId: string, defaultComponentName?: string): void {
		requireValid(name, "name", REGION_NAME);
		requireNotNull(componentId, "componentId");

		if (!this.hasRegion(name)) {
			throw new UnknownRegionError(`Region "${name}" is unknown and must be declared in component template.`);
		}

		let component: Nestable = this.getObject(componentId);

		if (!component && defaultComponentName) {
			component = this.getObject(defaultComponentName);
		}

		if (component) {
			this.setChild(name, component);
		} else {
			const error = new SetComponentError(`Unable to set component ${componentId} on region ${name}`);
			this.getLogger().error("", error);
		}
	}

	public tell(name: string, payload?: MessagePayload): void {
		switch (name) {
			case "addNamedElement":
				this.addNamedElement(payload["name"] as string, payload["element"] as HTMLElement);
				break;

			case "digest":
				this.digest();
				break;

			case "setParent":
				this.setParent(payload as Nestable);
				break;

			case "setParentContext":
				this.setParentContext(payload as Context);
				break;

			case "setItemFn":
				this.setItemFn(payload as () => unknown);
				break;

			case "setHolder":
				this.holder = payload as ComponentHolder | null;
				break;

			case "guardMove":
				this.guardMove(payload as ComponentHolder);
				break;

			case "leaveHolder":
				this.leaveHolder(payload as ComponentHolder);
				break;

			case DigestionActions.REQUEST_DIGESTION_SOURCES:
				this.requestDigestionSources(payload as DigestableSource[]);
				break;

			case DigestionActions.REQUEST_CHILD_COMPONENTS:
				this.requestChildComponents(payload as Nestable[]);
				break;

			case DigestionActions.REQUEST_DIGESTION_CANDIDATES:
				this.requestDigestionCandidates(payload as DigestionCandidateConsumer);
				break;

			default:
				COMPONENT_MACHINE.submit(name, this.machineState, payload);
		}
	}

	public message(channelName: string, messageName: string, payload: MessagePayload): void {
		this.receiver.message(channelName, messageName, payload);
	}

	public getEl(): HTMLElement {
		return this.el;
	}

	public getComponent(): Nestable {
		return this.component;
	}

	public getObject<T>(id: string, instanceArguments?: InstanceArgument[]): T {
		const argsToPass: unknown[] = concat([id], instanceArguments);
		const context: Context = this.getObjectContext();

		// eslint-disable-next-line prefer-spread
		return context.getObject.apply(context, argsToPass);
	}

	public getPrefix(): string {
		return this.options.prefix;
	}

	public isConnected(): boolean {
		return (
			this.options.alwaysConnected || (this.parent !== null && this.parent !== undefined && this.parent.$c().isConnected())
		);
	}

	public getScope(): Scope {
		return this.scope;
	}

	public watch<T>(expression: string, thisObject: CallBackThisObject, name: string, reducerFn?: (input: ModelValue) => T): void {
		requireNotNull(expression, "expression");
		this.mediate(expression, reducerFn).watch(thisObject, name);
	}

	public onExpressionValueChange<T>(
		expression: string,
		thisObject: CallBackThisObject,
		name: string,
		reducerFn?: (input: ModelValue) => T
	): void {
		this.watch(expression, thisObject, name, reducerFn);
	}

	public on(name: string, messageName: string, channel?: string): void {
		this.receiver
			.on(messageName)
			.forChannel(channel || INTERNAL_CHANNEL_NAME)
			.invoke(name, null as unknown as () => void, () => this.sync());
	}

	public getName(): string {
		return this.options.name;
	}

	public forElement<E extends HTMLElement>(name: string): ElementOperations<E> {
		requireNotNull(name, "name");
		const element: E = this.getNamedElement(name) as E;

		if (!isDefined(element)) {
			throw new UnknownElementError(`Unknown element: ${name}`);
		}

		return new ElementOperationsImpl<E>(element);
	}

	public forSeries(name: string): SeriesOperations {
		requireNotNull(name, "name");

		if (!this.seriesMap.has(name)) {
			throw new UnknownElementError(`Unknown series: ${name}`);
		}

		const series: Series = this.seriesMap.get(name);

		return new SeriesOperationsImpl(series);
	}

	public forForm(name: string): FormOperations {
		requireNotNull(name, "name");
		const form: HTMLFormElement = this.getNamedForm(name);

		if (!isDefined(form)) {
			throw new UnknownElementError(`Unknown form: ${name}.  The c-id atttibute may not be present on the form element.`);
		}

		return new FormOperationsImpl(form);
	}

	public forForms(): FormOperations {
		return new MultipleFormOperationsImpl(this.forms);
	}

	public getLogger(): Logger {
		return this.logger;
	}

	public getContext(): Context {
		return defaulted(this.context, this.parentContext);
	}

	public setItemFn(itemFn: () => unknown): void {
		this.externalItemLookup = isDefined(itemFn);
		this.itemLookupFn = this.externalItemLookup ? itemFn : emptyObject;
	}

	public getData(): unknown {
		return this.itemLookupFn();
	}

	public getId(): string {
		return this.id;
	}

	public getWatchScope(): unknown {
		return this.getScope();
	}

	public getNamedElement<E extends HTMLElement>(name: string): E {
		const element: E = this.namedElements[name] as E;
		return isDefined(element) ? element : null;
	}

	public getNamedForm(name: string): HTMLFormElement {
		const form: HTMLFormElement = this.namedForms[name] as HTMLFormElement;
		return isDefined(form) ? form : null;
	}

	public invoke(expression: string, params: unknown): void {
		try {
			this.invoker.invoke(expression, defaulted(params, {}));
			this.digest();
		} catch (e) {
			this.logger.ifError(
				() => `\n(${e.name}) thrown invoking behavior expression: ${expression}\n\nMessage: ${e.message}`,
				e
			);
		}
	}

	/**
	 * Returns the component's mediator for the expression and reducer, creating it on first use. Uses of the same
	 * expression (ignoring surrounding whitespace) with the same reducer function share one mediator, so the expression
	 * is evaluated once per digest pass. No reducer counts as asIdentity, which the mediator applies then.
	 */
	public mediate<T>(expression: string, reducerFn?: (input: ModelValue) => T): Mediator<T> {
		requireNotNull(expression, "expression");

		const key: string = expression.trim();
		const reducer: (input: ModelValue) => unknown = isDefined(reducerFn) ? reducerFn : asIdentity;
		const shared: SharedMediator[] = this.mediatorsByExpression.computeIfAbsent(key, () => []);
		const existing: SharedMediator = shared.find((candidate: SharedMediator) => candidate.reducerFn === reducer);
		let mediator: Mediator<T> = null;

		if (isDefined(existing)) {
			mediator = existing.mediator as Mediator<T>;
		} else {
			mediator = new MediatorImpl<T>(
				expression,
				this.scope,
				reducerFn,
				(value: T) => clone(this.cloneDepth, value),
				(first: unknown, second: unknown) => equals(this.equalsDepth, first, second),
				() => this.getContext()
			);

			shared.push({ reducerFn: reducer, mediator: mediator as MediatorImpl<unknown> });
			this.mediators.push(mediator as MediatorImpl<unknown>);
			mediator.tell(MediatorTransitions.INIT);

			if (this.mediatorsMounted) {
				mediator.tell(MediatorTransitions.MOUNT);
			}
		}

		return mediator;
	}

	public requestDigestionCandidates(consumer: DigestionCandidateConsumer): void {
		consumer.add(this.getId(), this.mediators);
	}

	public requestDigestionSources(sources: DigestableSource[]): void {
		if (this.externalItemLookup && isDefined(this.parent)) {
			sources.push(this.parent.$c());
		}

		for (const source of this.propagatingBehaviors) {
			sources.push(source);
		}
	}

	public getExtractor(): Attributes {
		return this.extractor;
	}

	public getModelFn(): () => unknown {
		return this.modelFn;
	}

	public getItemFn(): () => unknown {
		return this.itemFn;
	}

	public getModel(): unknown {
		return this.component;
	}

	/** Whether the component's onMount() is its own, not the default that does nothing (#929). */
	private definesOnMount(): boolean {
		return !isDefaultHook(this.component.onMount);
	}

	private validateEl(): void {
		if (this.el.tagName.toLowerCase() === "script") {
			throw new TemplateError("Templates must not have a script tag as the top level tag.");
		}
	}

	public addRegion(name: string, region: Region): Region {
		requireValid(name, "name", REGION_NAME);

		if (!this.regionMap.has(name)) {
			this.regionMap.put(name, region);
		}

		return this.regionMap.get(name);
	}

	public addSeries(name: string, series: Series): Series {
		requireValid(name, "name", SERIES_NAME);

		if (!this.seriesMap.has(name)) {
			this.seriesMap.put(name, series);
		}

		return this.seriesMap.get(name);
	}

	public createRegionName(): string {
		const name: string = ANONYMOUS_REGION_PREFIX + this.anonymousRegionNameIndex;
		++this.anonymousRegionNameIndex;

		return name;
	}

	public addBehavior(behavior: unknown): void {
		this.behaviors.add(behavior as Behavior<unknown, HTMLElement | Text, unknown>);

		if ((behavior as Behavior<unknown, HTMLElement | Text, unknown>).isFlagged(InternalBehaviorFlags.PROPAGATION)) {
			this.propagatingBehaviors.push(behavior as Behavior<unknown, HTMLElement | Text, unknown>);
		}
	}

	public addNamedElement(name: string, element: HTMLElement): void {
		if (isDefined(name) && isDefined(element)) {
			this.namedElements[name] = element;

			if (element.tagName.toLowerCase() === FORM_KEY) {
				this.namedForms[name] = element as HTMLFormElement;
			}
		}
	}

	public addForm(form: HTMLFormElement): void {
		this.forms.push(form);
	}

	public withFilter(expression: string): FilterBuilder {
		requireNotNull(expression, "expression");
		const watcher: Watcher<unknown[]> = new WatcherImpl<unknown[]>(this, expression);
		return new FilterBuilderImpl(this, watcher);
	}

	public $c(): ActionContinuation {
		return new ActionContinuationImpl(this.component, this, () => this.ready);
	}

	public addInterval(name: string, delay?: number): void {
		const callback: () => void = resolveNamedMethod(this.component, name) as () => void;
		this.intervals.add(callback, delay);
	}

	public postConstruct(): void {
		this.tell(ComponentTransitions.BOOTSTRAP);
	}

	protected getOptions(): InternalComponentOptions {
		return this.options;
	}

	protected getRegion(name: string): Region {
		requireValid(name, "name", REGION_NAME);

		return this.regionMap.get(name);
	}

	protected getSeries(name: string): Series {
		requireValid(name, "name", SERIES_NAME);

		return this.seriesMap.get(name);
	}

	protected render(): void {
		this.el = this.renderer.render();

		this.logger.ifTrace(() => "Rendered elements:\n" + this.el.outerHTML);

		if (this.el.tagName.toLowerCase() === "script") {
			throw new TemplateError(
				"Component template must not use a script tag as top-level element in component " + extractClassName(this.component)
			);
		}
	}

	protected setEl(el: HTMLElement): void {
		this.el = el;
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

	/** Gives the scope its m() and v(), so expressions evaluated before initialization (in the constructor) read the component. */
	private initScopeFunctions(): void {
		const localModelFn: () => unknown = () => this.component;
		this.modelFn = isDefined(this.options.parentModelFn) ? this.options.parentModelFn : localModelFn;
		this.scope.setMFn(this.modelFn);
		this.scope.setVFn(this.itemFn);
	}

	private initFields(): void {
		this.regionMap = new AdvancedMapImpl<Region>();
		this.seriesMap = new AdvancedMapImpl<Series>();
		this.anonymousRegionNameIndex = 0;
		this.propagatingBehaviors = [];
		this.behaviors = new BehaviorsImpl();
		this.namedForms = {};
		this.namedElements = {};
		this.forms = [];
		this.mediators = [];
		this.mediatorsByExpression = new AdvancedMapImpl<SharedMediator[]>();
		this.mediatorsMounted = false;
		this.parent = null;
		this.itemLookupFn = emptyObject;
		this.externalItemLookup = false;
		this.renderer = null;
		this.extractor = new AttributesImpl(this.options.prefix);
		this.scope = new ScopeImpl();
		this.intervals = new IntervalsImpl(this.component, () => this.sync());
		this.receiver = new ReceiverImpl(this.component);
	}

	private initRenderer(): void {
		const templateType: string = typeof this.template;

		if (templateType === JSType.STR) {
			this.renderer = new StringRendererImpl(this.template as string);
		} else if (
			templateType === JSType.OBJ &&
			isDefined(this.template["render"] && typeof this.template["render"] === JSType.FN)
		) {
			this.renderer = this.template as Renderer;
		} else if (this.template instanceof HTMLElement) {
			// TODO - Correctly check for HTMLElement
			this.renderer = new IdentityRendererImpl(this.template as HTMLElement);
		}

		if (!isDefined(this.renderer)) {
			throw new TemplateError(`Template must be a string, HTMLElement, or Renderer - ${templateType}`);
		}
	}

	private messageEventIf(condition: boolean, messageName: string, payload?: MessagePayload): void {
		if (condition) {
			this.message(CYDRAN_CHANNEL, messageName, payload);
		}
	}

	private tellBehaviors(name: string, payload?: MessagePayload): void {
		this.behaviors.tell(name, payload);
	}

	private tellMediators(name: string, payload?: MessagePayload): void {
		for (const mediator of this.mediators) {
			mediator.tell(name, payload);
		}
	}

	private messageChildren(channelName: string, messageName: string, payload?: MessagePayload): void {
		this.regionMap.each((region) => region.messageComponent(channelName, messageName, payload));
		this.seriesMap.each((series) => series.messageComponents(channelName, messageName, payload));
	}

	private findComponents(propagation: ToComponents): Nestable[] {
		let targets: Nestable[];

		switch (propagation) {
			case ToComponents.PARENT:
				targets = this.findAncestors().slice(0, 1);
				break;

			case ToComponents.PARENTS:
				targets = this.findAncestors();
				break;

			case ToComponents.IMMEDIATE_CHILDREN:
				targets = this.findChildren(this.component);
				break;

			case ToComponents.DESCENDANTS:
				targets = this.findDescendants(this.component);
				break;

			case ToComponents.ROOT:
				targets = [this.findRoot()];
				break;

			case ToComponents.GLOBALLY:
				targets = [this.findRoot()].concat(this.findDescendants(this.findRoot()));
				break;

			default:
				throw new IllegalArgumentError(`Unsupported propagation: ${propagation}`);
		}

		return targets;
	}

	private findAncestors(): Nestable[] {
		const ancestors: Nestable[] = [];
		let current: Nestable = this.parent;

		while (this.isNestedComponent(current)) {
			ancestors.push(current);
			current = current.$c().getParent();
		}

		return ancestors;
	}

	/**
	 * Whether the nestable is a component inside the component hierarchy: not missing, not the stage's anonymous parent,
	 * and not the stage's own component (whose parent is the anonymous parent), which holds the app's component in its
	 * body region.
	 */
	private isNestedComponent(nestable: Nestable): boolean {
		return (
			isDefined(nestable) &&
			!(nestable instanceof AnonymousParentNestable) &&
			!(nestable.$c().getParent() instanceof AnonymousParentNestable)
		);
	}

	private findRoot(): Nestable {
		const ancestors: Nestable[] = this.findAncestors();

		return ancestors.length > 0 ? ancestors[ancestors.length - 1] : this.component;
	}

	private findChildren(nestable: Nestable): Nestable[] {
		const children: Nestable[] = [];
		nestable.$c().tell(DigestionActions.REQUEST_CHILD_COMPONENTS, children);

		return children;
	}

	private findDescendants(nestable: Nestable): Nestable[] {
		const descendants: Nestable[] = [];
		const pending: Nestable[] = this.findChildren(nestable).reverse();

		while (pending.length > 0) {
			const current: Nestable = pending.pop();
			descendants.push(current);
			pending.push(...this.findChildren(current).reverse());
		}

		return descendants;
	}

	private requestChildComponents(components: Nestable[]): void {
		this.regionMap.each((region: Region) => {
			if (region.hasComponent()) {
				components.push(region.getComponent());
			}
		});

		this.behaviors.tell(DigestionActions.REQUEST_CHILD_COMPONENTS, components);
	}

	private messageBehaviors(channelName: string, messageName: string, payload?: MessagePayload): void {
		this.behaviors.message(channelName, messageName, payload);
	}

	private messageSubordinates(channelName: string, messageName: string, payload?: MessagePayload): void {
		this.messageBehaviors(channelName, messageName, payload);
		this.messageChildren(channelName, messageName, payload);
	}

	public setContext(context: Context): void {
		this.context = context;
	}

	private guardMove(target: ComponentHolder): void {
		if (isDefined(this.holder) && this.holder !== target) {
			this.holder.guardRemoval(this.component);
		}
	}

	private leaveHolder(target: ComponentHolder): void {
		if (isDefined(this.holder) && this.holder !== target) {
			this.holder.removeHeld(this.component);
		}
	}

	private setParentContext(parentContext: Context): void {
		this.parentContext = parentContext;
	}

	private setParent(parent: Nestable): void {
		if (this.machineState.isState(ComponentStates.BOOTSTRAPPED)) {
			this.tell(ComponentTransitions.INIT, null);
		}

		const bothPresentButDifferentResult: boolean = bothPresentButDifferent(parent, this.parent);
		const exactlyOneDefinedResult: boolean = exactlyOneDefined(parent, this.parent);
		const changed: boolean = bothPresentButDifferentResult || exactlyOneDefinedResult;
		const parentAdded: boolean = !!(parent !== null && this.parent === null);
		const parentRemoved: boolean = !!(parent === null && this.parent !== null);
		this.messageEventIf(parentAdded, Events.BEFORE_PARENT_ADDED, {});
		this.messageEventIf(parentRemoved, Events.BEFORE_PARENT_REMOVED, {});
		this.message(CYDRAN_CHANNEL, Events.BEFORE_PARENT_CHANGED, {});
		this.parent = parent;

		if (parentAdded && parent.$c().isMounted()) {
			this.tell(ComponentTransitions.MOUNT);
		} else if (parentRemoved) {
			this.tell(ComponentTransitions.UNMOUNT);
		} else if (changed) {
			this.tell(ComponentTransitions.UNMOUNT);

			if (parent.$c().isMounted()) {
				this.tell(ComponentTransitions.MOUNT);
			}
		}

		this.message(CYDRAN_CHANNEL, Events.AFTER_PARENT_CHANGED, {});
		this.messageEventIf(parentAdded, Events.AFTER_PARENT_ADDED, {});
		this.messageEventIf(parentRemoved, Events.AFTER_PARENT_REMOVED, {});
	}

}

const COMPONENT_MACHINE: Machine<ComponentInternalsImpl> = stateMachineBuilder<ComponentInternalsImpl>(
	ComponentStates.UNINITIALIZED
)
	.withState(ComponentStates.UNINITIALIZED, [])
	.withState(ComponentStates.BOOTSTRAPPED, [])
	.withState(ComponentStates.READY, [])
	.withState(ComponentStates.MOUNTED, [])
	.withState(ComponentStates.UNMOUNTED, [])
	.withTransition(ComponentStates.UNINITIALIZED, ComponentTransitions.BOOTSTRAP, ComponentStates.BOOTSTRAPPED, [
		ComponentInternalsImpl.prototype.bootstrap
	])
	.withTransition(ComponentStates.BOOTSTRAPPED, ComponentTransitions.INIT, ComponentStates.READY, [
		ComponentInternalsImpl.prototype.initialize
	])
	.withTransition(ComponentStates.READY, ComponentTransitions.MOUNT, ComponentStates.MOUNTED, [
		ComponentInternalsImpl.prototype.onMount
	])
	.withTransition(ComponentStates.MOUNTED, ComponentTransitions.UNMOUNT, ComponentStates.UNMOUNTED, [
		ComponentInternalsImpl.prototype.onUnmount
	])
	.withTransition(ComponentStates.UNMOUNTED, ComponentTransitions.MOUNT, ComponentStates.MOUNTED, [
		ComponentInternalsImpl.prototype.onRemount
	])
	.build();

export default ComponentInternalsImpl;
