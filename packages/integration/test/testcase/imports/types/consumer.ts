/*
 * Copyright (c) 2018-2026 The Cydran Team <https://cydran.io/>
 * SPDX-License-Identifier: MIT
 *
 * This file is part of Cydran and is licensed under the MIT License.
 * See the LICENSE file in the package root for details.
 */

// Type-checked by types.spec.ts as a consumer of @cydran/cydran, not run.

import { Component, create, Stage } from "@cydran/cydran";

class App extends Component {

	constructor() {
		super('<div><c-region name="slot"></c-region></div>');
	}

	// Under strict null checks this compiles only because set accepts null, which clears the region.
	public clearSlot(): void {
		this.$c().regions().set("slot", null);
	}

	// get returns null for an empty region, so strict code checks before using the result.
	public isSlotMounted(): boolean {
		const child: Component | null = this.$c().regions().get<Component>("slot");

		return child !== null && child.$c().isMounted();
	}

}

const stage: Stage = create("body", {});

stage.setComponent(new App());

// Under strict null checks this compiles only because setComponent accepts null, which empties the stage.
stage.setComponent(null);

export { stage };
