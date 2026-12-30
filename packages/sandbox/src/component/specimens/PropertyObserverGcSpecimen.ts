/*
 * Copyright (c) 2018-2026 The Cydran Team <https://cydran.io/>
 * SPDX-License-Identifier: MIT
 *
 * This file is part of Cydran and is licensed under the MIT License.
 * See the LICENSE file in the package root for details.
 */

import { Component, type MutableProperties } from "@cydran/cydran";
import TEMPLATE from "./PropertyObserverGcSpecimen.html?raw";

const KEY: string = "gcTestKey";

/**
 * Specimen: a property observer registered by METHOD NAME via
 * `properties().addPropertyObserver(key, this, "onPropChange")`. Property observers are held weakly
 * (ObservableImpl), but the name resolves to a prototype method — strongly reachable via the class —
 * so the observer survives GC. Verifies the observer keeps firing after GC.
 */
class PropertyObserverGcSpecimen extends Component {

	private n: number;

	private observed: string;

	private props: MutableProperties;

	constructor() {
		super(TEMPLATE);
		this.n = 0;
		this.observed = "none";
		this.props = null as unknown as MutableProperties;
	}

	public onMount(): void {
		// The `properties()` method guards readiness, so register once the component is mounted (ready), not in
		// the constructor.
		this.props = this.$c().properties() as unknown as MutableProperties;
		this.props.addPropertyObserver(KEY, this, "onPropChange");
	}

	public onPropChange(value: unknown): void {
		this.observed = "got=" + value;
	}

	public bump(): void {
		this.n++;
		this.props.set(KEY, this.n);
	}

}

export default PropertyObserverGcSpecimen;
