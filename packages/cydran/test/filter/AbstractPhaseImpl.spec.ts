/*
 * Copyright (c) 2018-2026 The Cydran Team <https://cydran.io/>
 * SPDX-License-Identifier: MIT
 *
 * This file is part of Cydran and is licensed under the MIT License.
 * See the LICENSE file in the package root for details.
 */

import { describe, expect, jest, test } from "@jest/globals";
import { Context } from "context/Context";
import GlobalContextImpl from "context/GlobalContextImpl";
import Watchable from "interface/ables/Watchable";
import ScopeImpl from "scope/ScopeImpl";
import IdentityPhaseImpl from "filter/IdentityPhaseImpl";
import AbstractPhaseImpl from "filter/AbstractPhaseImpl";
import Phase from "filter/Phase";
import { ListItem } from "CydranTypes";

function createWatchable(): Watchable {
	const context: Context = new GlobalContextImpl().createChild();
	context.getProperties().load({ "cydran.logging.level": "error" });

	return {
		onExpressionValueChange: () => {
			// Intentionally do nothing
		},
		evaluate: <T,>() => [] as T,
		getWatchScope: () => new ScopeImpl(),
		getContext: () => context
	};
}

/** A phase that keeps the items above a threshold and counts its runs. */
class AbovePhase extends AbstractPhaseImpl {

	public runs: number = 0;

	public threshold: number;

	constructor(previous: Phase, threshold: number) {
		super("test", "Above", previous, createWatchable());
		this.threshold = threshold;
	}

	protected execute(items: ListItem[]): ListItem[] {
		this.runs++;

		return items.filter((item: ListItem) => (item as number) > this.threshold);
	}

}

describe("AbstractPhaseImpl", () => {
	test("process runs every phase of the chain once", () => {
		const first: AbovePhase = new AbovePhase(new IdentityPhaseImpl(), 1);
		const second: AbovePhase = new AbovePhase(first, 2);

		expect(second.process([1, 2, 3, 4])).toEqual([3, 4]);
		expect(first.runs).toBe(1);
		expect(second.runs).toBe(1);
	});

	test("process runs the chain again for the same input and never returns null", () => {
		const first: AbovePhase = new AbovePhase(new IdentityPhaseImpl(), 1);
		const second: AbovePhase = new AbovePhase(first, 2);
		second.process([1, 2, 3, 4]);

		expect(second.process([1, 2, 3, 4])).toEqual([3, 4]);
		expect(first.runs).toBe(2);
		expect(second.runs).toBe(2);
	});

	test("a later phase's change is applied even when the earlier phases' output is the same", () => {
		const first: AbovePhase = new AbovePhase(new IdentityPhaseImpl(), 1);
		const second: AbovePhase = new AbovePhase(first, 2);
		second.process([1, 2, 3, 4]);
		second.threshold = 3;

		expect(second.process([1, 2, 3, 4])).toEqual([4]);
	});

	test("onChange calls the callback", () => {
		const specimen: AbovePhase = new AbovePhase(new IdentityPhaseImpl(), 1);
		const callback = jest.fn();
		specimen.setCallback(callback);
		specimen.onChange();

		expect(callback).toHaveBeenCalledTimes(1);
	});

	test("setCallback reaches the earlier phases", () => {
		const first: AbovePhase = new AbovePhase(new IdentityPhaseImpl(), 1);
		const second: AbovePhase = new AbovePhase(first, 2);
		const callback = jest.fn();
		second.setCallback(callback);
		first.onChange();

		expect(callback).toHaveBeenCalledTimes(1);
	});

	test("invalidate does not call the callback", () => {
		const first: AbovePhase = new AbovePhase(new IdentityPhaseImpl(), 1);
		const second: AbovePhase = new AbovePhase(first, 2);
		const callback = jest.fn();
		second.setCallback(callback);
		second.invalidate();

		expect(callback).not.toHaveBeenCalled();
	});
});
