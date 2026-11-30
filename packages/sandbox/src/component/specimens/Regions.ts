/*
 * Copyright (c) 2018-2026 The Cydran Team <https://cydran.io/>
 * SPDX-License-Identifier: MIT
 *
 * This file is part of Cydran and is licensed under the MIT License.
 * See the LICENSE file in the package root for details.
 */

import { Component } from "@cydran/cydran";
import TEMPLATE from "./Regions.html?raw";
import UlComponent from "./regions/UlComponent";
import InlineComponent from "./regions/InlineComponent";
import type Item from "./regions/Item";

class Regions extends Component {

	private items: Item[];

	private index: number;

	constructor() {
		super(TEMPLATE);
		this.items = [
			{
				firstName: "James",
				lastName: "Kirk"
			},
			{
				firstName: "Montgomery",
				lastName: "Scott"
			},
			{
				firstName: "Leonard",
				lastName: "McCoy"
			}
		];

		this.index = 0;
	}

	public onMount(): void {
		this.useUlComponent();
	}

	public useItem(index: number): void {
		this.index = index;
	}

	public useUlComponent(): void {
		this.$c().regions().set("item", new UlComponent());
	}

	public useInlineComponent(): void {
		this.$c().regions().set("item", new InlineComponent());
	}

}

export default Regions;
