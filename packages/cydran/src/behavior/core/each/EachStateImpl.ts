/*
 * Copyright (c) 2018-2027 The Cydran Team <https://cydran.io/>
 * SPDX-License-Identifier: MIT
 *
 * This file is part of Cydran and is licensed under the MIT License.
 * See the LICENSE file in the package root for details.
 */

import Alternative from "behavior/core/each/Alternative";
import EachState from "behavior/core/each/EachState";
import EachPlacement from "behavior/core/each/EachPlacement";
import DigestableSource from "behavior/DigestableSource";
import ComponentFactory from "component/ComponentFactory";
import ComponentTransitions from "component/ComponentTransitions";
import { Nestable } from "context/Context";
import SimpleMap from "interface/SimpleMap";
import ScopeImpl from "scope/ScopeImpl";
import { MessagePayload } from "CydranTypes";

class EachStateImpl implements EachState {

	private map: SimpleMap<Nestable>;

	private ids: string[];

	private itemFactory: ComponentFactory;

	private empty: Nestable;

	private first: Nestable;

	private last: Nestable;

	private alternatives: Alternative[];

	private localScope: ScopeImpl;

	private parent: Nestable;

	private shown: Set<Nestable>;

	constructor() {
		this.ids = [];
		this.map = {};
		this.itemFactory = null;
		this.empty = null;
		this.first = null;
		this.last = null;
		this.alternatives = [];
		this.localScope = null;
		this.parent = null;
		this.shown = new Set<Nestable>();
	}

	public requestChildComponents(components: Nestable[]): void {
		for (const key of Object.keys(this.map)) {
			components.push(this.map[key]);
		}

		for (const utility of [this.first, this.last, this.empty]) {
			if (utility) {
				components.push(utility);
			}
		}
	}

	public requestDigestionSources(sources: DigestableSource[]): void {
		for (const key of Object.keys(this.map)) {
			const component: Nestable = this.map[key];
			sources.push(component.$c());
		}

		if (this.first) {
			sources.push(this.first.$c());
		}

		if (this.last) {
			sources.push(this.last.$c());
		}

		if (this.empty) {
			sources.push(this.empty.$c());
		}
	}

	public mount(): void {
		this.tellShown(ComponentTransitions.MOUNT);
	}

	public unmount(): void {
		this.tellShown(ComponentTransitions.UNMOUNT);
	}

	/**
	 * Gives the empty, first, and last components the list now shows their parent, and takes it from those it no
	 * longer shows. Setting the parent mounts a utility when the parent is mounted, and clearing it unmounts it, so a
	 * utility is mounted, connected, and digested only while it is on the page.
	 */
	public updateUtilities(placement: EachPlacement): void {
		for (const utility of [this.empty, this.first, this.last]) {
			if (utility) {
				const isShown: boolean = placement.contains(utility.$c().getEl());
				const wasShown: boolean = this.shown.has(utility);

				if (isShown && !wasShown) {
					this.shown.add(utility);
					utility.$c().tell("setParent", this.parent);
				} else if (!isShown && wasShown) {
					this.shown.delete(utility);
					utility.$c().tell("setParent", null);
				}
			}
		}
	}

	public tellChildren(name: string, payload?: MessagePayload): void {
		if (this.empty) {
			this.empty.$c().tell(name, payload);
		}

		if (this.first) {
			this.first.$c().tell(name, payload);
		}

		if (this.last) {
			this.last.$c().tell(name, payload);
		}

		for (const key of Object.keys(this.map)) {
			const component: Nestable = this.map[key];
			component.$c().tell(name, payload);
		}
	}

	public setParent(parent: Nestable): void {
		this.parent = parent;
	}

	public getItemFactory(): ComponentFactory {
		return this.itemFactory;
	}

	public setItemFactory(itemFactory: ComponentFactory): void {
		this.itemFactory = itemFactory;
	}

	public getIds(): string[] {
		return this.ids;
	}

	public setIds(ids: string[]): void {
		this.ids = ids;
	}

	public getMap(): SimpleMap<Nestable> {
		return this.map;
	}

	public setMap(map: SimpleMap<Nestable>): void {
		this.map = map;
	}

	public getEmpty(): Nestable {
		return this.empty;
	}

	public setEmpty(empty: Nestable): void {
		this.empty = empty;
	}

	public getFirst(): Nestable {
		return this.first;
	}

	public setFirst(first: Nestable): void {
		this.first = first;
	}

	public getLast(): Nestable {
		return this.last;
	}

	public setLast(last: Nestable): void {
		this.last = last;
	}

	public getLocalScope(): ScopeImpl {
		return this.localScope;
	}

	public setLocalScope(localScope: ScopeImpl): void {
		this.localScope = localScope;
	}

	public addAlternative(alternative: Alternative): void {
		this.alternatives.push(alternative);
	}

	public findFactory(): ComponentFactory {
		let factory: ComponentFactory = this.itemFactory;

		if (this.alternatives.length > 0) {
			for (const alternative of this.alternatives) {
				if (alternative.test.test()) {
					factory = alternative.factory;
					break;
				}
			}
		}

		return factory;
	}

	private tellShown(name: string): void {
		for (const utility of [this.empty, this.first, this.last]) {
			if (this.shown.has(utility)) {
				utility.$c().tell(name);
			}
		}

		for (const key of Object.keys(this.map)) {
			const component: Nestable = this.map[key];
			component.$c().tell(name);
		}
	}

}

export default EachStateImpl;
