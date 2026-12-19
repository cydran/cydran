/*
 * Copyright (c) 2018-2026 The Cydran Team <https://cydran.io/>
 * SPDX-License-Identifier: MIT
 *
 * This file is part of Cydran and is licensed under the MIT License.
 * See the LICENSE file in the package root for details.
 */

import AbstractBehavior from "behavior/AbstractBehavior";
import { Attrs, INPUT_KEY, DOM_KEY, BEHAVIOR_EACH_RENDERED, BEHAVIOR_FORM_RESET, CHANGE_KEY } from "CydranConstants";

class MultiSelectValueModel extends AbstractBehavior<string | string[], HTMLSelectElement, unknown> {

	public onInit(): void {
		this.bridge(INPUT_KEY);
		this.on(INPUT_KEY).forChannel(DOM_KEY).invoke("onInput");
		this.bridge(CHANGE_KEY);
		this.on(CHANGE_KEY).forChannel(DOM_KEY).invoke("onInput");
		this.bridge(BEHAVIOR_FORM_RESET);
		this.on(BEHAVIOR_FORM_RESET).forChannel(DOM_KEY).invoke("onReset");
		this.bridge(BEHAVIOR_EACH_RENDERED);
		this.on(BEHAVIOR_EACH_RENDERED).forChannel(DOM_KEY).invoke("onOptionsRendered");
	}

	public onMount(): void {
		this.onChange(null as unknown as string | string[], this.getMediator().get());
		this.getMediator().watch(this, "onChange");
		this.onChange(null as unknown as string | string[], this.getMediator().get());
	}

	// eslint-disable-next-line @typescript-eslint/no-unused-vars
	public onInput(event?: Event): void {
		if (this.getEl().multiple) {
			const selectedValues: string[] = [];

			for (let i = 0; i < this.getEl().selectedOptions.length; i++) {
				const optValue: string = this.getEl()?.selectedOptions?.item(i)?.getAttribute(Attrs.VALUE) as string;
				selectedValues.push(optValue);
			}

			this.getMediator().set(selectedValues);
			this.sync();
		} else {
			this.getMediator().set(this.getEl()["value"]);
			this.sync();
		}
	}

	protected onChange(previous: string | string[], current: string | string[]): void {
		if (this.getEl().multiple) {
			current = current === null ? [] : current;

			for (let i = 0; i < this.getEl().options.length; i++) {
				const element: HTMLOptionElement = this.getEl().options.item(i) as HTMLOptionElement;
				element.selected = current.indexOf(element.value) !== -1;
			}
		} else {
			this.getEl().value = current as string;
		}
	}

	/**
	 * Applies the model's value again after c-each has rendered the options, without writing to the model.
	 */
	// eslint-disable-next-line @typescript-eslint/no-unused-vars
	protected onOptionsRendered(event?: Event): void {
		this.onChange(null as unknown as string | string[], this.getMediator().get());
	}

	// eslint-disable-next-line @typescript-eslint/no-unused-vars
	protected onReset(event?: Event): void {
		for (let i = 0; i < this.getEl().options.length; i++) {
			const element: HTMLOptionElement = this.getEl().options.item(i) as HTMLOptionElement;
			element.selected = element.defaultSelected;
		}

		this.onInput();
	}

}

export default MultiSelectValueModel;
