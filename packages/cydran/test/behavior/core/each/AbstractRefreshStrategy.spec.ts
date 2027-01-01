/*
 * Copyright (c) 2018-2027 The Cydran Team <https://cydran.io/>
 * SPDX-License-Identifier: MIT
 *
 * This file is part of Cydran and is licensed under the MIT License.
 * See the LICENSE file in the package root for details.
 */

import { describe, expect, jest, test } from "@jest/globals";
import AbstractRefreshStrategy from "behavior/core/each/AbstractRefreshStrategy";
import EachStateImpl from "behavior/core/each/EachStateImpl";
import ElementPlacement from "behavior/core/each/ElementPlacement";
import NoneIdStrategyImpl from "behavior/core/each/NoneIdStrategyImpl";
import { Nestable } from "context/Context";
import { ListItem } from "CydranTypes";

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

class RebuildingStrategy extends AbstractRefreshStrategy {

	public refresh(items: ListItem[]): void {
		this.rebuildMap(items, []);
	}

}

describe("AbstractRefreshStrategy", () => {
	test("rebuildMap() takes the parent from a removed item's component and removes its element", () => {
		const placement: ElementPlacement = new ElementPlacement(document.createElement("ul"));
		const state: EachStateImpl = new EachStateImpl();
		const [kept, removed] = [fake("kept"), fake("removed")];
		placement.append(kept.el);
		placement.append(removed.el);
		state.setMap({ a: kept.nestable, b: removed.nestable });
		const specimen: RebuildingStrategy = new RebuildingStrategy(
			placement,
			placement.createPopulator(),
			new NoneIdStrategyImpl("id"),
			state,
			() => null
		);

		specimen.refresh([{ id: "a" }]);

		expect(removed.tell.mock.calls).toEqual([["setParent", null]]);
		expect(kept.tell.mock.calls).toEqual([]);
		expect(placement.contains(removed.el)).toBe(false);
		expect(state.getMap()).toEqual({ a: kept.nestable });
	});
});
