/*
 * Copyright (c) 2018-2026 The Cydran Team <https://cydran.io/>
 * SPDX-License-Identifier: MIT
 *
 * This file is part of Cydran and is licensed under the MIT License.
 * See the LICENSE file in the package root for details.
 */

import { Component } from "@cydran/cydran";
import TEMPLATE from "./ModalContainer.html?raw";

interface ModalParams {

	name: string;

	title: string;

	closeable: boolean;

}

class ModalContainer extends Component {

	private title: string;

	private visible: boolean;

	private closeable: boolean;

	constructor() {
		super(TEMPLATE);
		this.$c().onMessage("show").forChannel("modal").invoke("showModal");
		this.$c().onMessage("hide").forChannel("modal").invoke("hideModal");
		this.title = "Modal Dialog";
		this.visible = false;
		this.closeable = false;
	}

	public showModal(payload: ModalParams) {
		this.$c().getLogger().info("Modal opening");
		this.$c().regions().setByObjectId("body", payload.name);
		this.title = payload.title;
		this.closeable = payload.closeable;
		this.visible = true;
	}

	public hideModal() {
		this.$c().getLogger().info("Modal closing");
		this.visible = false;
		this.$c().regions().set("body", null);
	}

}

export default ModalContainer;
