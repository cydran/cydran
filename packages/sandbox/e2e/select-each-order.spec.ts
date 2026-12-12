/*
 * Copyright (c) 2018-2026 The Cydran Team <https://cydran.io/>
 * SPDX-License-Identifier: MIT
 *
 * This file is part of Cydran and is licensed under the MIT License.
 * See the LICENSE file in the package root for details.
 */

import { test, expect } from "@playwright/test";

/**
 * Proves that `c-model` on a `<select>` whose options come from `c-each` shows the model's option whatever the
 * attribute order, at load and after the items and the model change together.
 */
test.describe("c-model and c-each on one select", () => {
	test("both attribute orders show the model's option", async ({ page }) => {
		await page.goto("/");
		await page.getByRole("link", { name: "Specimens" }).click();
		await page.getByRole("link", { name: "Select Each Order" }).click();

		const modelFirst = page.getByTestId("model-first");
		const eachFirst = page.getByTestId("each-first");
		const output = page.getByTestId("model-output");

		await expect(modelFirst).toHaveValue("b");
		await expect(eachFirst).toHaveValue("b");
		await expect(output).toHaveText("b");

		await page.getByTestId("replace-items").click();

		await expect(modelFirst).toHaveValue("e");
		await expect(eachFirst).toHaveValue("e");
		await expect(output).toHaveText("e");
	});

	test("a placeholder with an empty value shows while the model is empty", async ({ page }) => {
		await page.goto("/#/tutorials");
		await page.getByRole("button", { name: "Click Me!" }).click();

		const select = page.locator("select", { has: page.locator("option", { hasText: "Select One..." }) });

		await expect(select).toHaveValue("");
		await expect(select.locator("option:checked")).toHaveText("Select One...");
	});
});
