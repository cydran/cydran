/*
 * Copyright (c) 2018-2026 The Cydran Team <https://cydran.io/>
 * SPDX-License-Identifier: MIT
 *
 * This file is part of Cydran and is licensed under the MIT License.
 * See the LICENSE file in the package root for details.
 */

import ComponentInternals from "component/ComponentInternals";
import { Nestable, RegionContinuation } from "context/Context";
import { requireNotNull } from "util/Utils";

class RegionContinuationImpl implements RegionContinuation {

	private internals: ComponentInternals;

	constructor(internals: ComponentInternals) {
		this.internals = requireNotNull(internals, "internals");
	}

	/**
	 * Component has a {@link Region}
	 * @returns boolean - true | false
	 */
	public has(name: string): boolean {
		return this.internals.hasRegion(name);
	}

	/**
	 * Get the child component in a region.
	 * @param name - string name value of the region
	 * @returns the {@link Component} in the region, or null when the region holds no component
	 */
	public get<N extends Nestable>(name: string): N | null {
		return this.internals.getChild(name);
	}

	/**
	 * Set a child component into a region, or clear the region.
	 * @param name - string name value of the region
	 * @param component - the {@link Component} reference, or null to remove the region's component and leave it empty
	 */
	public set(name: string, component: Nestable | null): void {
		this.internals.setChild(name, component);
	}

	public setByObjectId(name: string, componentName: string, defaultComponentName?: string): void {
		this.internals.setByObjectId(name, componentName, defaultComponentName);
	}

}

export default RegionContinuationImpl;
