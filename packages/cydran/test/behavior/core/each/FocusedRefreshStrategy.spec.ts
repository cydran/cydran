/*
 * Copyright (c) 2018-2027 The Cydran Team <https://cydran.io/>
 * SPDX-License-Identifier: MIT
 *
 * This file is part of Cydran and is licensed under the MIT License.
 * See the LICENSE file in the package root for details.
 */

import { afterEach, describe, expect, jest, test } from "@jest/globals";
import EachStateImpl from "behavior/core/each/EachStateImpl";
import ElementPlacement from "behavior/core/each/ElementPlacement";
import FocusedRefreshStrategy from "behavior/core/each/FocusedRefreshStrategy";
import NoneIdStrategyImpl from "behavior/core/each/NoneIdStrategyImpl";
import { Nestable } from "context/Context";

interface Fake {

	nestable: Nestable;

	tell: jest.Mock;

	el: HTMLElement;

}

function fake(name: string): Fake {
	const tell: jest.Mock = jest.fn();
	const el: HTMLElement = document.createElement("li");
	el.setAttribute("name", name);
	const nestable: Nestable = { $c: () => ({ tell: tell, getEl: () => el }) } as unknown as Nestable;

	return { nestable: nestable, tell: tell, el: el };
}

describe("FocusedRefreshStrategy", () => {
	afterEach(() => {
		document.body.innerHTML = "";
	});

	test("refresh() removes the empty component when the first item arrives while it holds the focus", () => {
		const element: HTMLElement = document.createElement("ul");
		document.body.appendChild(element);
		const placement: ElementPlacement = new ElementPlacement(element);
		const state: EachStateImpl = new EachStateImpl();
		const [empty, item] = [fake("empty"), fake("item")];
		const input: HTMLInputElement = document.createElement("input");
		empty.el.appendChild(input);
		placement.append(empty.el);
		state.setEmpty(empty.nestable);
		input.focus();
		const specimen: FocusedRefreshStrategy = new FocusedRefreshStrategy(
			placement,
			placement.createPopulator(),
			new NoneIdStrategyImpl("id"),
			state,
			() => item.nestable
		);

		specimen.refresh([{ id: "x" }]);

		expect([placement.contains(empty.el), placement.contains(item.el)]).toEqual([false, true]);
	});
});
