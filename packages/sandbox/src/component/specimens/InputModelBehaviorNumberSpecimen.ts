/*
 * Copyright (c) 2018-2026 The Cydran Team <https://cydran.io/>
 * SPDX-License-Identifier: MIT
 *
 * This file is part of Cydran and is licensed under the MIT License.
 * See the LICENSE file in the package root for details.
 */

import { Component } from "@cydran/cydran";
import TEMPLATE from "./InputModelBehaviorNumberSpecimen.html?raw";

/**
 * Specimen: two-way `c-model` on `<input type="number">`.
 *
 * The NUMBER accessor strategy of `ValuedModelBehavior` binds via `el.valueAsNumber`,
 * so `value` is a real `number`. The `{{m().value + 1}}` mirror proves that: a numeric
 * add yields e.g. `43`, whereas a string add would yield `"421"`.
 */
class InputModelBehaviorNumberSpecimen extends Component {

	private value: number;

	constructor() {
		super(TEMPLATE);
		this.value = 42;
	}

	public stamp(): void {
		this.value = 100;
	}

	public zero(): void {
		this.value = 0;
	}

}

export default InputModelBehaviorNumberSpecimen;
