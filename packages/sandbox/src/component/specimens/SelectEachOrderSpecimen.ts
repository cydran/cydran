/*
 * Copyright (c) 2018-2026 The Cydran Team <https://cydran.io/>
 * SPDX-License-Identifier: MIT
 *
 * This file is part of Cydran and is licensed under the MIT License.
 * See the LICENSE file in the package root for details.
 */

import { Component } from "@cydran/cydran";
import TEMPLATE from "./SelectEachOrderSpecimen.html?raw";

interface Option {

	id: string;

	title: string;

}

function toOptions(ids: string[]): Option[] {
	return ids.map((id: string) => ({ id: id, title: id.toUpperCase() }));
}

/**
 * Specimen: `c-model` on a `<select>` whose options are rendered by `c-each`, once with `c-model` first and once with
 * `c-each` first. Both selects follow the model, whatever the attribute order.
 */
class SelectEachOrderSpecimen extends Component {

	private items: Option[];

	private choice: string;

	constructor() {
		super(TEMPLATE);
		this.items = toOptions(["a", "b", "c"]);
		this.choice = "b";
	}

	public replaceItems(): void {
		this.items = toOptions(["d", "e", "f"]);
		this.choice = "e";
	}

}

export default SelectEachOrderSpecimen;
