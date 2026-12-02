/*
 * Copyright (c) 2018-2026 The Cydran Team <https://cydran.io/>
 * SPDX-License-Identifier: MIT
 *
 * This file is part of Cydran and is licensed under the MIT License.
 * See the LICENSE file in the package root for details.
 */

// Type-checked by types.spec.ts, which expects it to fail: get returns null for an empty region.

import { Component } from "@cydran/cydran";

class App extends Component {

	constructor() {
		super('<div><c-region name="slot"></c-region></div>');
	}

	public isSlotMounted(): boolean {
		const child = this.$c().regions().get<Component>("slot");

		return child.$c().isMounted();
	}

}

export { App };
