/*
 * Copyright (c) 2018-2027 The Cydran Team <https://cydran.io/>
 * SPDX-License-Identifier: MIT
 *
 * This file is part of Cydran and is licensed under the MIT License.
 * See the LICENSE file in the package root for details.
 */

import { describe, expect, jest, test } from "@jest/globals";
import EachStateImpl from "behavior/core/each/EachStateImpl";
import ElementPlacement from "behavior/core/each/ElementPlacement";
import EmptyRefreshStrategy from "behavior/core/each/EmptyRefreshStrategy";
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

describe("EmptyRefreshStrategy", () => {
	test("refresh() takes the parent from every item's component and shows only the empty component", () => {
		const placement: ElementPlacement = new ElementPlacement(document.createElement("ul"));
		const state: EachStateImpl = new EachStateImpl();
		const [one, two, empty] = [fake("one"), fake("two"), fake("empty")];
		placement.append(one.el);
		placement.append(two.el);
		state.setMap({ a: one.nestable, b: two.nestable });
		state.setEmpty(empty.nestable);

		new EmptyRefreshStrategy(placement, state).refresh([]);

		expect([one.tell.mock.calls, two.tell.mock.calls]).toEqual([[["setParent", null]], [["setParent", null]]]);
		expect([placement.contains(one.el), placement.contains(two.el), placement.contains(empty.el)]).toEqual([
			false,
			false,
			true
		]);
		expect(state.getMap()).toEqual({});
	});
});
