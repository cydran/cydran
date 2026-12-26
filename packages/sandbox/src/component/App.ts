/*
 * Copyright (c) 2018-2026 The Cydran Team <https://cydran.io/>
 * SPDX-License-Identifier: MIT
 *
 * This file is part of Cydran and is licensed under the MIT License.
 * See the LICENSE file in the package root for details.
 */

import { CYDRAN_CHANNEL, Component, Events } from "@cydran/cydran";
import TEMPLATE from "./App.html?raw";

class App extends Component {

	private value: {
		first: string;
	};

	constructor() {
		super(TEMPLATE, {
			styles: "font-size: 20px;"
		});
		this.$c().onMessage("navigate").forChannel("navigation").invoke("navigate");
		this.$c().onMessage(Events.AFTER_CHILD_CHANGED).forChannel(CYDRAN_CHANNEL).invoke("onRegionChange");
		this.value = {
			first: "A parent value"
		};
	}

	public navigate(name: string): void {
		this.$c()
			.regions()
			.setByObjectId("body", "page:" + name, "page:notFound");
	}

	public onRegionChange(payload: { name: string }): void {
		this.$c()
			.getLogger()
			.ifTrace(() => "Updated region: " + payload.name);
	}

}

export default App;
