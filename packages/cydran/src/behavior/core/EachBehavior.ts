/*
 * Copyright (c) 2018-2027 The Cydran Team <https://cydran.io/>
 * SPDX-License-Identifier: MIT
 *
 * This file is part of Cydran and is licensed under the MIT License.
 * See the LICENSE file in the package root for details.
 */

import EachAttributes from "behavior/core/each/EachAttributes";
import ScopeImpl from "scope/ScopeImpl";
import ComponentFactory from "component/ComponentFactory";
import IdStrategy from "behavior/core/each/IdStrategy";
import { BEHAVIOR_EACH_RENDERED, DEFAULT_ID_KEY } from "CydranConstants";
import GeneratedIdStrategyImpl from "behavior/core/each/GeneratedIdStrategyImpl";
import ExpressionIdStrategyImpl from "behavior/core/each/ExpressionIdStrategyImpl";
import NoneIdStrategyImpl from "behavior/core/each/NoneIdStrategyImpl";
import InvalidIdStrategyImpl from "behavior/core/each/InvalidIdStrategyImpl";
import DigestableSource from "behavior/DigestableSource";
import { isDefined } from "util/Utils";
import { TemplateError } from "error/Errors";
import BehaviorFlags from "behavior/BehaviorFlags";
import EachIdStrategies from "behavior/core/each/EachIdStrategies";
import {
	validateDefined,
	validateNotEmptyString,
	validateNotNullIfFieldEquals,
	validateNullUnlessFieldEquals,
	validateOneOf
} from "validator/Validations";
import AbstractContainerBehavior from "behavior/AbstractContainerBehavior";
import RefreshStrategy from "behavior/core/each/RefreshStrategy";
import UnfocusedRefreshStrategy from "behavior/core/each/UnfocusedRefreshStrategy";
import Populator from "behavior/core/each/Populator";
import EachPlacement from "behavior/core/each/EachPlacement";
import ElementPlacement from "behavior/core/each/ElementPlacement";
import EachStateImpl from "behavior/core/each/EachStateImpl";
import EachChildParser from "behavior/core/each/EachChildParser";
import EachConfig from "behavior/core/each/EachConfig";
import EachConfigImpl from "behavior/core/each/EachConfigImpl";
import EmbeddedComponentFactoryImpl from "behavior/core/each/EmbeddedComponentFactoryImpl";
import UtilityComponentFactoryImpl from "component/UtilityComponentFactoryImpl";
import EachTemplateAttributes from "behavior/core/each/EachTemplateAttributes";
import EmptyRefreshStrategy from "behavior/core/each/EmptyRefreshStrategy";
import FocusedRefreshStrategy from "behavior/core/each/FocusedRefreshStrategy";
import { Nestable } from "context/Context";
import Type from "interface/Type";
import { ListItem } from "CydranTypes";
import ComponentContainer from "component/ComponentContainer";

const DEFAULT_ATTRIBUTES: EachAttributes = {
	mode: "generated",
	idkey: DEFAULT_ID_KEY,
	expression: null
};

type CreateFactoryFn = (
	template: HTMLTemplateElement,
	params: EachTemplateAttributes,
	factory: Type<ComponentFactory>
) => ComponentFactory;

class EachBehavior extends AbstractContainerBehavior<ListItem[], HTMLElement, EachAttributes> implements ComponentContainer {

	private state: EachStateImpl;

	private config: EachConfig;

	private scopeItem: unknown;

	private refreshing: boolean;

	private refreshPending: boolean;

	private idStrategy: IdStrategy;

	private placement: EachPlacement;

	private populator: Populator;

	private emptyRefreshStrategy: RefreshStrategy;

	private unfocusedRefreshStrategy: RefreshStrategy;

	private focusedRefreshStrategy: RefreshStrategy;

	constructor() {
		super();
		this.setFlag(BehaviorFlags.CHILD_CONSUMPTION_PROHIBITED);
		this.setDefaults(DEFAULT_ATTRIBUTES);
		this.setValidations({
			idkey: [validateDefined, validateNotEmptyString],
			expression: [
				validateNotEmptyString,
				validateNotNullIfFieldEquals("mode", "expression"),
				validateNullUnlessFieldEquals("mode", "expression")
			],
			mode: [validateDefined, validateOneOf("none", "generated", "expression")]
		});
		this.state = new EachStateImpl();
		this.refreshing = false;
		this.refreshPending = false;
	}

	public onInit(): void {
		this.placement = this.createPlacement();
		this.populator = this.placement.createPopulator();
		this.config = this.createConfig();
	}

	public onMount(): void {
		this.initScope();
		this.initIdStrategy();
		this.initStrategies();
		this.state.setParent(this.getTargetComponent());
		this.parseChildElements();
		this.initChildElements(this.getMediator().get());
		this.state.updateUtilities(this.placement);

		if (this.isMutable()) {
			this.getMediator().watch(this, "onChange");
		}

		this.state.mount();
		this.announceRendered();
	}

	public onUnmount(): void {
		this.state.unmount();
	}

	public onRemount(): void {
		this.state.mount();
	}

	public requestDigestionSources(sources: DigestableSource[]): void {
		this.state.requestDigestionSources(sources);
	}

	public requestChildComponents(components: Nestable[]): void {
		this.state.requestChildComponents(components);
	}

	/**
	 * Renders the list again. A change that arrives while the list is rendering (a new item's digest after its
	 * onMount() sees the ids the refresh just stored on the items) is rendered once the current rendering is done,
	 * since the list's map of components isn't complete before then.
	 */
	protected onChange(previous: ListItem[], current: ListItem[]): void {
		if (this.refreshing) {
			this.refreshPending = true;
		} else {
			this.refreshing = true;

			try {
				this.refresh(current);

				while (this.refreshPending) {
					this.refreshPending = false;
					this.refresh(this.getMediator().get());
				}
			} finally {
				this.refreshing = false;
				this.refreshPending = false;
			}

			this.state.updateUtilities(this.placement);
			this.announceRendered();
		}
	}

	/**
	 * Tells the other behaviors on the host element that its children were rendered, so that one whose state depends
	 * on them, such as c-model on a select, can apply it again.
	 */
	protected announceRendered(): void {
		this.notify(BEHAVIOR_EACH_RENDERED, {});
	}

	protected initChildElements(items: ListItem[] = []): void {
		if (items.length === 0) {
			this.emptyRefreshStrategy.refresh(items);
		} else {
			this.unfocusedRefreshStrategy.refresh(items);
		}
	}

	/**
	 * Creates the placement the list renders into. The attribute form renders into its host element.
	 */
	protected createPlacement(): EachPlacement {
		return new ElementPlacement(this.getEl());
	}

	/**
	 * Creates the configuration used when parsing the slot templates, including how validation messages name the list.
	 */
	protected createConfig(): EachConfig {
		const subject: string = `Element with attribute ${this.getBehaviorPrefix()}`;
		const location: string = `when the parent element has a ${this.getPrefix()} attribute present on an element`;

		return new EachConfigImpl(this.getExpression(), this.getPrefix(), this.getBehaviorPrefix(), subject, location);
	}

	private refresh(current: ListItem[]): void {
		const items: ListItem[] = current || [];

		if (items.length === 0) {
			this.emptyRefreshStrategy.refresh(items);
		} else if (this.placement.isFocused()) {
			this.focusedRefreshStrategy.refresh(items);
		} else {
			this.unfocusedRefreshStrategy.refresh(items);
		}
	}

	private initScope(): void {
		const localScope = new ScopeImpl();
		const modelFn: () => unknown = () => this.getModelFn();
		const itemFn: () => unknown = () => this.scopeItem;
		localScope.setParent(this.getTargetComponent().$c().scope() as ScopeImpl);
		localScope.setMFn(modelFn);
		localScope.setVFn(itemFn);
		this.state.setLocalScope(localScope);
	}

	private initIdStrategy(): void {
		switch (this.getParams().mode) {
			case EachIdStrategies.GENERATED:
				this.idStrategy = new GeneratedIdStrategyImpl(this.getParams().idkey);
				break;

			case EachIdStrategies.NONE:
				this.idStrategy = new NoneIdStrategyImpl(this.getParams().idkey);
				break;

			case EachIdStrategies.EXPRESSION:
				this.idStrategy = new ExpressionIdStrategyImpl(this.getParams().expression, this.getLogger());
				break;

			default:
				this.idStrategy = new InvalidIdStrategyImpl();
		}

		this.idStrategy.init();
	}

	private initStrategies(): void {
		this.emptyRefreshStrategy = new EmptyRefreshStrategy(this.placement, this.state);
		this.unfocusedRefreshStrategy = new UnfocusedRefreshStrategy(this.placement, this.populator, this.idStrategy, this.state, (
			item: ComponentFactory
		) => this.create(item));
		this.focusedRefreshStrategy = new FocusedRefreshStrategy(this.placement, this.populator, this.idStrategy, this.state, (
			item: ComponentFactory
		) => this.create(item));
	}

	private parseChildElements(): void {
		const element: HTMLElement = this.getEl();
		const createFactoryFn: CreateFactoryFn = (template, params, factory) => this.createFactory(template, params, factory);
		const parser: EachChildParser = new EachChildParser(this.state, this.config, createFactoryFn);

		parser.parse(element, this.isValidated());

		this.placement.clear();

		if (this.state.getEmpty()) {
			this.placement.append(this.state.getEmpty().$c().getEl());
		}
	}

	private create(item: ComponentFactory): Nestable {
		this.scopeItem = item;
		let factory: ComponentFactory = null;

		try {
			factory = this.state.findFactory();
		} finally {
			this.scopeItem = null;
		}

		if (!isDefined(factory)) {
			throw new TemplateError(`template structure for an ${EachBehavior.name} structure is incorrect or incomplete`);
		}

		return factory.create(item);
	}

	private createFactory(template: HTMLTemplateElement, params: EachTemplateAttributes, factory: Type<unknown>): ComponentFactory {
		const valueFn: () => unknown = isDefined(params.value) ? () => this.mediate(params.value).get() : this.getValueFn();
		// The empty, first, and last components get their parent only while shown (EachStateImpl.updateUtilities())
		const parent: Nestable = factory === UtilityComponentFactoryImpl ? null : this.getTargetComponent();

		return isDefined(params.component)
			? new EmbeddedComponentFactoryImpl(this.getContext(), params.component, params.context, parent)
			: (new factory(
					this.getContext(),
					template.innerHTML.trim(),
					this.getTargetComponent().$c().getPrefix(),
					parent,
					this.getParentId(),
					this.getModelFn(),
					valueFn
				) as ComponentFactory);
	}

}

export default EachBehavior;
