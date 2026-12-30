/*
 * Copyright (c) 2018-2026 The Cydran Team <https://cydran.io/>
 * SPDX-License-Identifier: MIT
 *
 * This file is part of Cydran and is licensed under the MIT License.
 * See the LICENSE file in the package root for details.
 */

// Type-checked by types.spec.ts as a consumer of @cydran/cydran, not run.

import { AbstractBehavior, argumentsBuilder, Component, Context, create, Stage } from "@cydran/cydran";

class App extends Component {

	constructor() {
		super('<div><c-region name="slot"></c-region></div>');
	}

	// Under strict null checks this compiles only because set accepts null, which clears the region.
	public clearSlot(): void {
		this.$c().regions().set("slot", null);
	}

	// The get method returns null for an empty region, so strict code checks before using the result.
	public isSlotMounted(): boolean {
		const child: Component | null = this.$c().regions().get<Component>("slot");

		return child !== null && child.$c().isMounted();
	}

}

// Under strict null checks this compiles only because a parameter check may return null when the value is fine.
class SizeBehavior extends AbstractBehavior<unknown, HTMLElement, { size: number }> {

	constructor() {
		super();
		this.setValidations({ size: [(value: unknown) => (Number.isInteger(value) ? null : "must be a whole number")] });
	}

}

// Under strict TypeScript these compile only because a factory is typed as receiving its argument values as one array.
function registerFactories(context: Context): void {
	context.registerPrototypeWithFactory(
		"first",
		(args: unknown[]) => ({ first: args[0] }),
		argumentsBuilder().withConstant("x").build()
	);
	context.registerSingletonWithFactory("label", (args) => String(args[0]), argumentsBuilder().withConstant(1).build());
	context.registerPrototypeWithFactory("plain", () => ({ plain: true }));
}

const stage: Stage = create("body", {});

stage.setComponent(new App());

// Under strict null checks this compiles only because setComponent accepts null, which empties the stage.
stage.setComponent(null);

export { registerFactories, SizeBehavior, stage };
