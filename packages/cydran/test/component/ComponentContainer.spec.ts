/*
 * Copyright (c) 2018-2026 The Cydran Team <https://cydran.io/>
 * SPDX-License-Identifier: MIT
 *
 * This file is part of Cydran and is licensed under the MIT License.
 * See the LICENSE file in the package root for details.
 */

import { describe, expect, test } from "@jest/globals";
import { isComponentContainer } from "component/ComponentContainer";

describe("ComponentContainer", () => {
	test("isComponentContainer is true for an object with requestChildComponents", () => {
		expect(isComponentContainer({ requestChildComponents: () => [] })).toBe(true);
	});

	test("isComponentContainer is false for other values", () => {
		expect(isComponentContainer({})).toBe(false);
		expect(isComponentContainer({ requestChildComponents: "no" })).toBe(false);
		expect(isComponentContainer(null)).toBe(false);
		expect(isComponentContainer(undefined)).toBe(false);
	});
});
