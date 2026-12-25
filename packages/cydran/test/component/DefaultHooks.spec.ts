/*
 * Copyright (c) 2018-2026 The Cydran Team <https://cydran.io/>
 * SPDX-License-Identifier: MIT
 *
 * This file is part of Cydran and is licensed under the MIT License.
 * See the LICENSE file in the package root for details.
 */

import { isDefaultHook, markDefaultHook } from "component/DefaultHooks";
import Component from "component/Component";
import ElementComponent from "component/ElementComponent";
import { describe, expect, test } from "@jest/globals";

class WithHook extends Component {

	public onMount(): void {
		// A hook of its own
	}

}

class WithoutHook extends Component {}

describe("DefaultHooks", () => {
	test("the onMount() of Component and ElementComponent are default hooks", () => {
		expect(isDefaultHook(Component.prototype.onMount)).toBe(true);
		expect(isDefaultHook(ElementComponent.prototype.onMount)).toBe(true);
	});

	test("an inherited default onMount() is a default hook", () => {
		expect(isDefaultHook(WithoutHook.prototype.onMount)).toBe(true);
	});

	test("an overriding onMount() isn't a default hook", () => {
		expect(isDefaultHook(WithHook.prototype.onMount)).toBe(false);
	});

	test("the other default hooks aren't marked", () => {
		expect(isDefaultHook(Component.prototype.onUnmount)).toBe(false);
		expect(isDefaultHook(Component.prototype.onRemount)).toBe(false);
	});

	test("a marked function is a default hook", () => {
		const hookFn: () => void = () => {
			// Nothing
		};
		expect(isDefaultHook(hookFn)).toBe(false);
		markDefaultHook(hookFn);
		expect(isDefaultHook(hookFn)).toBe(true);
	});

	test("values that aren't functions aren't default hooks", () => {
		expect(isDefaultHook(null)).toBe(false);
		expect(isDefaultHook(undefined)).toBe(false);
		expect(isDefaultHook({})).toBe(false);
	});
});
