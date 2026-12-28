/*
 * Copyright (c) 2018-2026 The Cydran Team <https://cydran.io/>
 * SPDX-License-Identifier: MIT
 *
 * This file is part of Cydran and is licensed under the MIT License.
 * See the LICENSE file in the package root for details.
 */

import SimpleMap from "interface/SimpleMap";
import Scope from "scope/Scope";
import { SCOPE_KEY } from "CydranConstants";
import { cloneShallow, isDefined, requireValid } from "util/Utils";
import emptyObject from "function/emptyObject";
import { ScopeItem } from "CydranTypes";

class ScopeImpl implements Scope {

	// Held weakly, so a child scope (and the component behind it) can be collected once nothing else refers to it
	private children: WeakRef<ScopeImpl>[];

	private prunedLength: number;

	private localItems: SimpleMap<ScopeItem>;

	private items: SimpleMap<ScopeItem>;

	private parent: ScopeImpl;

	private mFn: () => unknown;

	private vFn: () => unknown;

	constructor() {
		this.children = [];
		this.prunedLength = 0;
		this.localItems = {};
		this.items = {};
		this.parent = null;
		this.mFn = () => ({});
		this.vFn = () => ({});
	}

	public extend(): Scope {
		const child = new ScopeImpl();
		child.setParent(this);

		return child;
	}

	public setParent(parent: ScopeImpl): void {
		if (!parent) {
			return;
		}

		if (this.parent) {
			this.parent.removeChild(this);
		}

		this.parent = parent;
		this.parent.addChild(this);
		this.refresh();
		this.refreshChildren();
	}

	public addChild(child: ScopeImpl): void {
		if (child) {
			this.children.push(new WeakRef(child));

			// Pruning only when the list has doubled keeps the cost per child constant on average
			if (this.children.length > 2 * this.prunedLength) {
				this.prune();
			}
		}
	}

	public removeChild(child: ScopeImpl): void {
		this.children = this.children.filter((ref: WeakRef<ScopeImpl>) => {
			const current: ScopeImpl | undefined = ref.deref();

			return isDefined(current) && current !== child;
		});
		this.prunedLength = this.children.length;
	}

	public getItems(): SimpleMap<ScopeItem> {
		return this.items;
	}

	public getItemsCopy(): SimpleMap<ScopeItem> {
		return cloneShallow(this.items);
	}

	public add(name: string, item: ScopeItem): Scope {
		requireValid(name, "name", SCOPE_KEY);
		this.localItems[name] = item;
		this.refresh();
		this.refreshChildren();

		return this;
	}

	public remove(name: string): Scope {
		requireValid(name, "name", SCOPE_KEY);
		delete this.localItems[name];
		this.refresh();
		this.refreshChildren();

		return this;
	}

	public get<T>(name: string): T {
		requireValid(name, "name", SCOPE_KEY);
		const result: T = this.localItems[name] as T;

		return isDefined(result) ? result : (null as T);
	}

	public getMFn(): () => unknown {
		return this.mFn;
	}

	public setMFn(mFn: () => unknown) {
		this.mFn = isDefined(mFn) ? mFn : emptyObject;
	}

	public getVFn(): () => unknown {
		return this.vFn;
	}

	public setVFn(vFn: () => unknown) {
		this.vFn = isDefined(vFn) ? vFn : emptyObject;
	}

	private refresh(): void {
		this.items = {};

		if (this.parent) {
			const parentItems: SimpleMap<ScopeItem> = this.parent.getItems();

			for (const key of Object.keys(parentItems)) {
				this.items[key] = parentItems[key];
			}
		}

		for (const key of Object.keys(this.localItems)) {
			this.items[key] = this.localItems[key];
		}
	}

	// Walks the whole subtree, each scope after its parent, because a component's scope is two levels below its context's
	private refreshChildren(): void {
		this.prune();

		for (const ref of this.children) {
			const child: ScopeImpl | undefined = ref.deref();

			if (isDefined(child)) {
				child.refresh();
				child.refreshChildren();
			}
		}
	}

	private prune(): void {
		this.children = this.children.filter((ref: WeakRef<ScopeImpl>) => isDefined(ref.deref()));
		this.prunedLength = this.children.length;
	}

}

export default ScopeImpl;
