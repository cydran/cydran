/*
 * Copyright (c) 2018-2026 The Cydran Team <https://cydran.io/>
 * SPDX-License-Identifier: MIT
 *
 * This file is part of Cydran and is licensed under the MIT License.
 * See the LICENSE file in the package root for details.
 */

import { describe, expect, jest, test } from "@jest/globals";
import EachStateImpl from "behavior/core/each/EachStateImpl";
import ElementPlacement from "behavior/core/each/ElementPlacement";
import ComponentTransitions from "component/ComponentTransitions";
import { Nestable } from "context/Context";

function nestable(name: string): Nestable {
	return { name: name } as unknown as Nestable;
}

describe("EachStateImpl", () => {
	test("requestChildComponents adds the items, then first, last, and empty", () => {
		const specimen: EachStateImpl = new EachStateImpl();
		const first: Nestable = nestable("first");
		const last: Nestable = nestable("last");
		const empty: Nestable = nestable("empty");
		const one: Nestable = nestable("one");
		const two: Nestable = nestable("two");
		specimen.setMap({ a: one, b: two });
		specimen.setFirst(first);
		specimen.setLast(last);
		specimen.setEmpty(empty);
		const components: Nestable[] = [];
		specimen.requestChildComponents(components);

		expect(components).toEqual([one, two, first, last, empty]);
	});

	test("requestChildComponents adds the empty component while there are items", () => {
		const specimen: EachStateImpl = new EachStateImpl();
		const empty: Nestable = nestable("empty");
		const one: Nestable = nestable("one");
		specimen.setMap({ a: one });
		specimen.setEmpty(empty);
		const components: Nestable[] = [];
		specimen.requestChildComponents(components);

		expect(components).toEqual([one, empty]);
	});

	test("requestChildComponents adds nothing for templates that aren't defined", () => {
		const specimen: EachStateImpl = new EachStateImpl();
		const components: Nestable[] = [];
		specimen.requestChildComponents(components);

		expect(components).toEqual([]);
	});
});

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

describe("EachStateImpl utility components", () => {
	function setUp(): { specimen: EachStateImpl; placement: ElementPlacement; parent: Nestable; utilities: Fake[]; item: Fake } {
		const specimen: EachStateImpl = new EachStateImpl();
		const placement: ElementPlacement = new ElementPlacement(document.createElement("ul"));
		const parent: Nestable = fake("parent").nestable;
		const [empty, first, last] = [fake("empty"), fake("first"), fake("last")];
		const item: Fake = fake("item");
		specimen.setParent(parent);
		specimen.setEmpty(empty.nestable);
		specimen.setFirst(first.nestable);
		specimen.setLast(last.nestable);
		specimen.setMap({ a: item.nestable });

		return { specimen: specimen, placement: placement, parent: parent, utilities: [empty, first, last], item: item };
	}

	test("updateUtilities() gives the shown ones the parent and takes it from those no longer shown", () => {
		const { specimen, placement, parent, utilities } = setUp();
		const [empty, first, last] = utilities;

		placement.append(empty.el);
		specimen.updateUtilities(placement);
		expect(empty.tell.mock.calls).toEqual([["setParent", parent]]);
		expect([first.tell.mock.calls, last.tell.mock.calls]).toEqual([[], []]);

		empty.tell.mockClear();
		placement.clear();
		placement.append(first.el);
		placement.append(last.el);
		specimen.updateUtilities(placement);
		expect(empty.tell.mock.calls).toEqual([["setParent", null]]);
		expect([first.tell.mock.calls, last.tell.mock.calls]).toEqual([[["setParent", parent]], [["setParent", parent]]]);
	});

	test("updateUtilities() tells nothing when nothing changed", () => {
		const { specimen, placement, utilities } = setUp();
		const [empty] = utilities;
		placement.append(empty.el);
		specimen.updateUtilities(placement);
		empty.tell.mockClear();

		specimen.updateUtilities(placement);

		expect(utilities.map((utility: Fake) => utility.tell.mock.calls.length)).toEqual([0, 0, 0]);
	});

	test("mount() and unmount() tell the shown utility components and the items", () => {
		const { specimen, placement, utilities, item } = setUp();
		const [empty, first, last] = utilities;
		placement.append(empty.el);
		specimen.updateUtilities(placement);
		empty.tell.mockClear();

		specimen.mount();
		specimen.unmount();

		expect(empty.tell.mock.calls).toEqual([[ComponentTransitions.MOUNT], [ComponentTransitions.UNMOUNT]]);
		expect(item.tell.mock.calls).toEqual([[ComponentTransitions.MOUNT], [ComponentTransitions.UNMOUNT]]);
		expect([first.tell.mock.calls, last.tell.mock.calls]).toEqual([[], []]);
	});
});
