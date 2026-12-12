/*
 * Copyright (c) 2018-2026 The Cydran Team <https://cydran.io/>
 * SPDX-License-Identifier: MIT
 *
 * This file is part of Cydran and is licensed under the MIT License.
 * See the LICENSE file in the package root for details.
 */

import GlobalContextImpl from "context/GlobalContextImpl";
import { JSDOM } from "jsdom";
import Component from "component/Component";
import ComponentOptions from "component/ComponentOptions";
import BehaviorDependencies from "behavior/BehaviorDependencies";
import EachBehavior from "behavior/core/EachBehavior";
import Behavior from "behavior/Behavior";
import BehaviorTransitions from "behavior/BehaviorTransitions";
import StageImpl from "stage/StageImpl";
import { BEHAVIOR_EACH_RENDERED } from "CydranConstants";
import { afterEach, beforeEach, describe, expect, test } from "@jest/globals";

const testPrefix: string = "prefix";
const testModelFn: Function = () => {
	/**/
};
const testItem: Object = {};

const doc = new JSDOM(`
	<div id="whack" c:each="m().data" c:each:mode="none">
		<template c:type="item><div/></template>
		<c-region c:name="xyz"></c-region>
	</div>
	`).window.document;

class SimpleComponent extends Component {

	constructor(template: string, options?: ComponentOptions) {
		super(template, options);
	}

}

const dependencies: BehaviorDependencies = {
	el: doc.querySelector("div"),
	expression: "true",
	model: {
		data: [
			{ id: 0, name: "zero" },
			{ id: 1, name: "one" },
			{ id: 2, name: "two" },
			{ id: 3, name: "three" },
			{ id: 4, name: "four" }
		]
	},
	parent: null,
	prefix: "prefix",
	behaviorPrefix: "c",
	validated: false,
	mutable: true
};

function createBehavior(): Behavior<any, any, any> {
	const specimen: Behavior<any, any, any> = new EachBehavior();
	specimen.tell(BehaviorTransitions.INIT, dependencies);

	return specimen;
}

describe("EachBehavior", () => {
	test("Each constructor - with dependencies", () => {
		expect(GlobalContextImpl).not.toBeUndefined();
		const emed = createBehavior();
		expect(emed).not.toBeNull();
	});
});

interface Row {

	id: string;

}

class ListComponent extends Component {

	public items: Row[];

	constructor(template: string) {
		super(template);
		this.items = [{ id: "a" }];
	}

	public replaceItems(ids: string[]): void {
		this.items = ids.map((id: string) => ({ id: id }));
		this.$c().sync();
	}

}

function mountOnStage(component: Component): StageImpl {
	const stage: StageImpl = new StageImpl("#app", { "cydran.startup.synchronous": true });
	stage.start();
	stage.setComponent(component);

	return stage;
}

describe("EachBehavior rendered event", () => {
	let stage: StageImpl = null;

	let count: number = 0;

	const countEvent: () => void = () => {
		count++;
	};

	beforeEach(() => {
		document.body.innerHTML = "<div id='app'></div>";
		count = 0;
		document.addEventListener(BEHAVIOR_EACH_RENDERED, countEvent);
	});

	afterEach(() => {
		document.removeEventListener(BEHAVIOR_EACH_RENDERED, countEvent);
		stage.$release();
	});

	test("is sent to the host element after mount and after each change", () => {
		const component: ListComponent = new ListComponent(
			`<ul c-each="m().items" c-each-mode="expression" c-each-expression="v().id"><template c-type="item"><li>{{v().id}}</li></template></ul>`
		);
		const targets: string[] = [];
		const recordTarget: (event: Event) => void = (event: Event) => targets.push((event.target as HTMLElement).tagName);
		document.addEventListener(BEHAVIOR_EACH_RENDERED, recordTarget);
		stage = mountOnStage(component);

		expect(count).toEqual(1);

		component.replaceItems(["b", "c"]);
		document.removeEventListener(BEHAVIOR_EACH_RENDERED, recordTarget);

		expect(count).toEqual(2);
		expect(targets).toEqual(["UL", "UL"]);
	});
});
