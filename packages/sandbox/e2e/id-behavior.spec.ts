/*
 * Copyright (c) 2018-2026 The Cydran Team <https://cydran.io/>
 * SPDX-License-Identifier: MIT
 *
 * This file is part of Cydran and is licensed under the MIT License.
 * See the LICENSE file in the package root for details.
 */

import { test, expect } from "@playwright/test";

/**
 * Proves `c-id` registers a named element reachable via `$c().forElement(name)`
 * (focus/blur), and that it does NOT set the DOM `id` attribute.
 */
test.describe("c-id behavior", () => {
	test("registers a named element for forElement, without setting a DOM id", async ({ page }) => {
		await page.goto("/");
		await page.getByRole("link", { name: "Specimens" }).click();
		await page.getByRole("link", { name: "Id Behavior" }).click();

		const target = page.getByTestId("target");

		// c-id does not set the DOM id attribute.
		await expect(target).not.toHaveAttribute("id");

		// Not focused initially.
		await expect(target).not.toBeFocused();

		// The forElement("myField").focus() method chain focuses the registered element.
		await page.getByTestId("focus-btn").click();
		await expect(target).toBeFocused();

		// The forElement("myField").blur() method chain removes focus.
		await page.getByTestId("blur-btn").click();
		await expect(target).not.toBeFocused();
	});
});
