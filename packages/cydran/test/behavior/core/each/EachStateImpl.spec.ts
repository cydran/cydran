/*
 * Copyright (c) 2018-2026 The Cydran Team <https://cydran.io/>
 * SPDX-License-Identifier: MIT
 *
 * This file is part of Cydran and is licensed under the MIT License.
 * See the LICENSE file in the package root for details.
 */

import { describe, expect, test } from "@jest/globals";
import EachStateImpl from "behavior/core/each/EachStateImpl";
import { Nestable } from "context/Context";

function nestable(name: string): Nestable {
	return { name: name } as unknown as Nestable;
}

describe("EachStateImpl", () => {
	test("requestChildComponents adds the items, then first, last and empty", () => {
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
