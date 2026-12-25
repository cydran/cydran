/*
 * Copyright (c) 2018-2026 The Cydran Team <https://cydran.io/>
 * SPDX-License-Identifier: MIT
 *
 * This file is part of Cydran and is licensed under the MIT License.
 * See the LICENSE file in the package root for details.
 */

import ComponentInternals from "component/ComponentInternals";
import ComponentOptions from "component/ComponentOptions";
import Renderer from "component/Renderer";
import InternalComponentOptions from "component/InternalComponentOptions";
import { ActionContinuation, Context, Nestable } from "context/Context";
import ComponentInternalsImpl from "component/ComponentInternalsImpl";
import { markDefaultHook } from "component/DefaultHooks";

class ElementComponent extends HTMLElement implements Nestable {

	private ____internal$$cydran____: ComponentInternals;

	private shadow: ShadowRoot;

	/**
	 * Constructor
	 * @param template - string value representation of a template
	 * @param options - optional {@link ComponentOptions} argument
	 */
	constructor(template: string | HTMLElement | Renderer, options?: ComponentOptions) {
		super();
		this.____internal$$cydran$$init____(template, options as InternalComponentOptions);
		this.shadow = this.attachShadow({ mode: "closed" });
		this.shadow.appendChild(this.$c().getEl());
	}

	public setContext(context: Context): void {
		this.____internal$$cydran____.setContext(context);
	}

	/**
	 * Activity to execute when the component is mounted on the {@linkcode Stage } for the first time
	 */
	public onMount(): void {
		// Intentionally do nothing by default
	}

	/**
	 * Activity to execute when the component is un-mounted from the {@linkcode Stage }
	 */
	public onUnmount(): void {
		// Intentionally do nothing by default
	}

	/**
	 * Activity to execute when the component is re-mounted on the {@linkcode Stage }
	 */
	public onRemount(): void {
		// Intentionally do nothing by default
	}

	public $c(): ActionContinuation {
		return this.____internal$$cydran____.$c();
	}

	protected ____internal$$cydran$$init____(template: string | HTMLElement | Renderer, options: InternalComponentOptions): void {
		this.____internal$$cydran____ = new ComponentInternalsImpl(this, template, options);
		this.____internal$$cydran____.postConstruct();
	}

}

markDefaultHook(ElementComponent.prototype.onMount);

export default ElementComponent;
