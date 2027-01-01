/*
 * Copyright (c) 2018-2027 The Cydran Team <https://cydran.io/>
 * SPDX-License-Identifier: MIT
 *
 * This file is part of Cydran and is licensed under the MIT License.
 * See the LICENSE file in the package root for details.
 */

import Region from "component/Region";
import Tellable from "interface/ables/Tellable";
import { extractClassName, isDefined } from "util/Utils";
import ElementReference from "component/ElementReference";
import ComponentInternals from "component/ComponentInternals";
import { LockedRegionError, UnknownComponentError } from "error/Errors";
import ElementReferenceImpl from "component/ElementReferenceImpl";
import { asBoolean } from "util/AsFunctions";
import RegionAttributes from "behavior/core/region/RegionAttributes";
import {
	validateAllValuesAllowed,
	validateDefined,
	validateRequestableObjectPath,
	validateValidRegionName
} from "validator/Validations";
import BehaviorDependencies from "behavior/BehaviorDependencies";
import AbstractContainerBehavior from "behavior/AbstractContainerBehavior";
import DigestableSource from "behavior/DigestableSource";
import { Context, Nestable } from "context/Context";
import { MessagePayload } from "CydranTypes";
import ComponentTransitions from "component/ComponentTransitions";
import ComponentHolder from "component/ComponentHolder";

const DEFAULT_ATTRIBUTES: RegionAttributes = {
	lock: false,
	path: null,
	name: null,
	value: null
};

class RegionBehavior
	extends AbstractContainerBehavior<unknown, HTMLElement, RegionAttributes>
	implements Region, Tellable, ComponentHolder
{

	private component: Nestable;

	private parent: ComponentInternals;

	private name: string;

	private itemFn: () => unknown;

	private expression: string;

	private element: ElementReference<HTMLElement>;

	private locked: boolean;

	public dependencies: BehaviorDependencies;

	constructor(parent: ComponentInternals) {
		super();
		this.element = null as unknown as ElementReference<HTMLElement>;
		this.name = null as unknown as string;
		this.itemFn = null as unknown as () => unknown;
		this.component = null as unknown as Nestable;
		this.parent = parent;
		this.expression = null as unknown as string;
		this.locked = false;
		this.dependencies = null as unknown as BehaviorDependencies;
		this.setDefaults(DEFAULT_ATTRIBUTES);
		this.setValidations({
			lock: [validateDefined],
			name: [validateValidRegionName],
			path: [validateRequestableObjectPath],
			value: [validateAllValuesAllowed]
		});
		this.setConverters({
			lock: asBoolean
		});
		this.setDefaultExpression("");
		this.setPrefixed(false);
	}

	public onInit(dependencies: BehaviorDependencies): void {
		this.element = new ElementReferenceImpl<HTMLElement>(dependencies.el as HTMLElement, "Empty");
		const nameFromAttribute: string = this.getParams().name;
		this.name = isDefined(nameFromAttribute) ? nameFromAttribute : dependencies.parent.createRegionName();
		this.setLoggerName(`Region ${this.name} for ${dependencies.parent.getId()}`);
		dependencies.parent.addRegion(this.name, this);
		this.dependencies = dependencies;
	}

	public onMount(): void {
		const path: string = this.getParams().path;
		const valueExpression: string = this.getParams().value;

		this.itemFn = isDefined(valueExpression) ? () => this.parent.evaluate(valueExpression) : null;
		this.expression = valueExpression;

		if (isDefined(path) && path !== "") {
			const contextToUse: Context = this.dependencies.parent.getContext();
			const component: Nestable = contextToUse.getObject(path);

			if (!isDefined(component)) {
				const componentClassName: string = extractClassName(this.dependencies.parent.getComponent());
				throw new UnknownComponentError(`Unknown component ${path} referenced in component ${componentClassName}`);
			}

			this.setComponent(component);
		}

		const explicitlyLocked: boolean = this.getParams().lock;
		const implicitlyLocked: boolean = isDefined(path) && path !== "" && !isDefined(this.getParams().name);
		this.locked = explicitlyLocked || implicitlyLocked;
	}

	public hasExpression(): boolean {
		return isDefined(this.expression);
	}

	public getComponent<N extends Nestable>(): N | null {
		return this.component as N | null;
	}

	public onUnmount(): void {
		// The component held here leaves the page with its holder
		if (isDefined(this.component) && this.component.$c().isMounted()) {
			this.component.$c().tell(ComponentTransitions.UNMOUNT);
		}
	}

	public onRemount(): void {
		// The component was unmounted with the holder, or set while the holder was off the page
		if (isDefined(this.component) && !this.component.$c().isMounted()) {
			this.component.$c().tell(ComponentTransitions.MOUNT);
		}
	}

	public requestDigestionSources(sources: DigestableSource[]): void {
		if (this.hasExpression() && isDefined(this.component)) {
			sources.push(this.component.$c());
		}
	}

	public setComponent(component: Nestable | null): void {
		if (isDefined(this.component) && this.locked) {
			throw new LockedRegionError(`Region ${this.name} is locked and can not be updated`);
		}

		if (this.component === component) {
			this.getLogger().trace("Component unchanged, so not setting.");
			return;
		}

		if (isDefined(component)) {
			// A component held by another region or series leaves it first
			component.$c().tell("guardMove", this);
			component.$c().tell("leaveHolder", this);
		}

		if (isDefined(component)) {
			this.getLogger().ifTrace(() => `Setting component ${component.$c().getId()}`);
			component.$c().tell("setParentContext", this.parent.getContext());
		}

		if (isDefined(this.component)) {
			this.component.$c().tell("setItemFn", null);
			this.component.$c().tell("setHolder", null);
		}

		if (isDefined(component)) {
			component.$c().tell("setItemFn", this.itemFn);
			component.$c().tell("setHolder", this);
		}

		if (isDefined(component) && !isDefined(this.component)) {
			// Component being set, no existing component
			this.component = component;
			this.element.set(this.component.$c().getEl());
			this.component.$c().tell("setParent", this.parent.getComponent());
		} else if (!isDefined(component) && isDefined(this.component)) {
			// Component being nulled, existing component present
			this.component.$c().tell("setParent", null);
			this.component = null;
			this.element.set(null);
		} else if (isDefined(component) && isDefined(this.component)) {
			// Component being set, existing component present
			this.component.$c().tell("setParent", null);
			this.component = component;
			this.element.set(this.component.$c().getEl());
			this.component.$c().tell("setParent", this.parent.getComponent());
		}
	}

	public guardRemoval(component: Nestable): void {
		if (this.locked && this.component === component) {
			throw new LockedRegionError(`Region ${this.name} is locked and can not be updated`);
		}
	}

	public removeHeld(component: Nestable): void {
		if (this.component === component) {
			this.parent.setChild(this.name, null);
		}
	}

	public tellComponent(name: string, payload: MessagePayload): void {
		if (isDefined(this.component)) {
			this.component.$c().tell(name, payload);
		}
	}

	public messageComponent(channelName: string, messageName: string, payload: MessagePayload): void {
		if (isDefined(this.component)) {
			this.component.$c().send(messageName, payload).onChannel(channelName).toSelf();
		}
	}

	public hasComponent(): boolean {
		return isDefined(this.component);
	}

	public $release() {
		this.setComponent(null);
	}

}

export default RegionBehavior;
