/*
 * Copyright (c) 2018-2027 The Cydran Team <https://cydran.io/>
 * SPDX-License-Identifier: MIT
 *
 * This file is part of Cydran and is licensed under the MIT License.
 * See the LICENSE file in the package root for details.
 */

import { assertNullGuarded } from "test/TestUtils";
import { Context, Nestable } from "context/Context";
import Component from "component/Component";
import ComponentInternalsImpl from "component/ComponentInternalsImpl";
import ComponentHolder from "component/ComponentHolder";
import InternalComponentOptions from "component/InternalComponentOptions";
import DomUtils from "dom/DomUtils";
import { IllegalArgumentError, NullValueError } from "error/Errors";
import { JSType, FORM_KEY, ToComponents } from "CydranConstants";
import RegionBehavior from "behavior/core/RegionBehavior";
import GlobalContextImpl from "context/GlobalContextImpl";
import ContextLoggerImpl from "log/ContextLoggerImpl";
import DigestionCandidateConsumer from "digest/DigestionCandidateConsumer";
import { asBoolean, asIdentity, asString } from "util/AsFunctions";
import StageImpl from "stage/StageImpl";
import MediatorImpl from "mediator/MediatorImpl";
import MediatorTransitions from "mediator/MediatorTransitions";
import { afterEach, beforeEach, describe, expect, jest, test } from "@jest/globals";

const context: Context = new GlobalContextImpl();
const opts: InternalComponentOptions = { context: context };

const template: string = "<div><p>stuff here</p><!-- comment here --></div>";

class TestComponent extends Component {

	public testItems: string[] = ["Jack", "Jill", "Billy", "Suzy"];

	constructor() {
		super(template);
	}

}

const testComponent: Component = new TestComponent();

const CHANNEL: string = "GOOFY";
const MSG_NAME: string = "DOFFUS";

let cii: ComponentInternalsImpl = null;

describe("ComponentInternalsImpl", () => {
	beforeEach(() => {
		cii = new ComponentInternalsImpl(testComponent, template, opts);
	});

	afterEach(() => {
		cii = null;
	});

	test("new ComponentInternalsImpl - null template", () => {
		assertNullGuarded("template", () => new ComponentInternalsImpl(testComponent, null, null));
	});

	test("new ComponentInternalsImpl() - normal", () => {
		expect(cii).not.toBeNull();
	});

	test("getLogger(): Logger", () => {
		expect(cii.getLogger()).not.toBeNull();
	});

	test("set/get Data(data: any): void?|any", () => {
		const data = { name1: "bubba", name2: "sally" };
		const spyCii: ComponentInternalsImpl = jest.spyOn(cii, "setItemFn") as unknown as ComponentInternalsImpl;
		const dataFn: () => any = () => data;
		cii.setItemFn(dataFn);
		expect(spyCii).toHaveBeenNthCalledWith(1, dataFn);
		expect(data).toEqual(cii.getData());
	});

	test("isValidated", () => {
		const validated: boolean = cii.isValidated();
		expect(validated).not.toBeTruthy();
	});

	test("init", () => {
		const spyCii: ComponentInternalsImpl = jest.spyOn(cii, "init") as unknown as ComponentInternalsImpl;
		cii.init();
		expect(spyCii).toHaveBeenCalledTimes(1);
	});

	test("initialize", () => {
		const spyCii: ComponentInternalsImpl = jest.spyOn(cii, "initialize") as unknown as ComponentInternalsImpl;
		expect(() => cii.initialize()).toThrowError();
		expect(spyCii).toHaveBeenCalledTimes(1);
	});

	test("digest", () => {
		const spyCii: ComponentInternalsImpl = jest.spyOn(cii, "digest") as unknown as ComponentInternalsImpl;
		expect(() => cii.digest()).toThrowError();
		expect(spyCii).toHaveBeenCalledTimes(1);
	});

	test("onMount", () => {
		const spyCii: ComponentInternalsImpl = jest.spyOn(cii, "onMount") as unknown as ComponentInternalsImpl;
		expect(() => cii.onMount()).toThrowError();
		expect(spyCii).toHaveBeenCalledTimes(1);
	});

	test("onUnmount", () => {
		const spyCii: ComponentInternalsImpl = jest.spyOn(cii, "onUnmount") as unknown as ComponentInternalsImpl;
		expect(() => cii.onUnmount()).toThrowError();
		expect(spyCii).toHaveBeenCalledTimes(1);
	});

	test("onRemount", () => {
		const spyCii: ComponentInternalsImpl = jest.spyOn(cii, "onRemount") as unknown as ComponentInternalsImpl;
		expect(() => cii.onRemount()).toThrowError();
		expect(spyCii).toHaveBeenCalledTimes(1);
	});

	test("getId", () => {
		const spyCii: ComponentInternalsImpl = jest.spyOn(cii, "getId") as unknown as ComponentInternalsImpl;
		const wkId: string = cii.getId();
		expect(spyCii).toHaveBeenCalledTimes(1);
		expect(wkId).not.toBeNull();
	});

	test("getWatchScope", () => {
		const spyCii: ComponentInternalsImpl = jest.spyOn(cii, "getWatchScope") as unknown as ComponentInternalsImpl;
		const result: any = cii.getWatchScope();
		expect(spyCii).toHaveBeenCalledTimes(1);
		expect(result).not.toBeNull();
	});

	test("createRegionName", () => {
		const spyCii: ComponentInternalsImpl = jest.spyOn(cii, "createRegionName") as unknown as ComponentInternalsImpl;
		const result: string = cii.createRegionName();
		expect(spyCii).toHaveBeenCalledTimes(1);
		expect(result).not.toBeNull();
	});

	test("getComponent", () => {
		const spyCii: ComponentInternalsImpl = jest.spyOn(cii, "getComponent") as unknown as ComponentInternalsImpl;
		const result: Component = cii.getComponent() as Component;
		expect(spyCii).toHaveBeenCalledTimes(1);
		expect(result).not.toBeNull();
	});

	test("isConnected", () => {
		const spyCii: ComponentInternalsImpl = jest.spyOn(cii, "isConnected") as unknown as ComponentInternalsImpl;
		const result: boolean = cii.isConnected();
		expect(spyCii).toHaveBeenCalledTimes(1);
		expect(result).toBe(false);
	});

	test("forElement", () => {
		const spyCii: ComponentInternalsImpl = jest.spyOn(cii, "forElement") as unknown as ComponentInternalsImpl;
		expect(() => cii.forElement("ugly-id")).toThrowError();
		expect(spyCii).toHaveBeenCalledTimes(1);
	});

	test("forForm - null name", () => {
		const spyCii: ComponentInternalsImpl = jest.spyOn(cii, "forForm") as unknown as ComponentInternalsImpl;
		expect(() => cii.forForm(null)).toThrowError();
		expect(spyCii).toHaveBeenCalledTimes(1);
	});

	test("forForm - unknown name", () => {
		const spyCii: ComponentInternalsImpl = jest.spyOn(cii, "forForm") as unknown as ComponentInternalsImpl;
		expect(() => cii.forForm("ugly-form")).toThrowError();
		expect(spyCii).toHaveBeenCalledTimes(1);
	});

	test("forForms", () => {
		const spyCii: ComponentInternalsImpl = jest.spyOn(cii, "forForms") as unknown as ComponentInternalsImpl;
		expect(() => cii.forForms()).toThrowError(NullValueError);
		expect(spyCii).toHaveBeenCalledTimes(1);
	});

	test("getModelFn", () => {
		const spyCii: ComponentInternalsImpl = jest.spyOn(cii, "getModelFn") as unknown as ComponentInternalsImpl;
		const result: Function = cii.getModelFn();
		expect(result).not.toBeNull();
		expect(typeof result).toEqual(JSType.UND);
		expect(spyCii).toHaveBeenCalledTimes(1);
	});

	test("getModel", () => {
		const spyCii: ComponentInternalsImpl = jest.spyOn(cii, "getModel") as unknown as ComponentInternalsImpl;
		const result: any = cii.getModel();
		expect(result).not.toBeNull();
		expect(spyCii).toHaveBeenCalledTimes(1);
	});

	test("invoke", () => {
		const spyCii: ComponentInternalsImpl = jest.spyOn(cii, "invoke") as unknown as ComponentInternalsImpl;
		expect(() => cii.invoke("m().testItems", {})).toThrowError();
		expect(spyCii).toHaveBeenCalledTimes(1);
	});

	test("mediate", () => {
		const spyCii: ComponentInternalsImpl = jest.spyOn(cii, "mediate") as unknown as ComponentInternalsImpl;
		expect(() => cii.mediate("m().testItems")).toThrowError();
		expect(spyCii).toHaveBeenCalledTimes(1);
	});

	test("addRegion", () => {
		const spyCii: ComponentInternalsImpl = jest.spyOn(cii, "addRegion") as unknown as ComponentInternalsImpl;
		const regName: string = cii.createRegionName();
		expect(() => cii.addRegion(regName, new RegionBehavior(cii))).toThrowError();
		expect(spyCii).toHaveBeenCalledTimes(1);
	});

	test("addBehavior", () => {
		const spyCii: ComponentInternalsImpl = jest.spyOn(cii, "addBehavior") as unknown as ComponentInternalsImpl;
		expect(() => cii.addBehavior(new RegionBehavior(cii))).toThrowError();
		expect(spyCii).toHaveBeenCalledTimes(1);
	});

	test("addNamedElement", () => {
		const spyCii: ComponentInternalsImpl = jest.spyOn(cii, "addNamedElement") as unknown as ComponentInternalsImpl;
		const elName: string = "Wack";
		const inElem: HTMLInputElement = DomUtils.createElement("input");
		inElem.name = elName;
		expect(() => cii.addNamedElement(elName, inElem)).toThrowError();
		expect(spyCii).toHaveBeenCalledTimes(1);
	});

	test("addForm", () => {
		const spyCii: ComponentInternalsImpl = jest.spyOn(cii, "addForm") as unknown as ComponentInternalsImpl;
		const elName: string = "wack-form";
		const inElem: HTMLFormElement = DomUtils.createElement(FORM_KEY);
		inElem.name = elName;
		expect(() => cii.addForm(inElem)).toThrowError();
		expect(spyCii).toHaveBeenCalledTimes(1);
	});
});

describe("ComponentInternalsImpl logger", () => {
	function createContext(level: string): Context {
		const result: Context = new GlobalContextImpl().createChild();
		result.getProperties().load({ "cydran.logging.level": level });

		return result;
	}

	test("is keyed component-<id> and labeled with the component name and id", () => {
		const specimen: ComponentInternalsImpl = new ComponentInternalsImpl(testComponent, template, { name: "Sample" });
		specimen.bootstrap();

		expect(specimen.getLogger().getKey()).toEqual("component-" + specimen.getId());
		expect(specimen.getLogger().getLabel()).toEqual("Component[Sample] " + specimen.getId());
	});

	test("reads the properties of the component's context and follows a change of it", () => {
		const specimen: ComponentInternalsImpl = new ComponentInternalsImpl(testComponent, template, {});
		specimen.bootstrap();
		specimen.setContext(createContext("fatal"));

		expect((specimen.getLogger() as ContextLoggerImpl).getLevel()).toEqual("FATAL");

		specimen.setContext(createContext("warn"));

		expect((specimen.getLogger() as ContextLoggerImpl).getLevel()).toEqual("WARN");
	});

	test("gets the context segments of a child context", () => {
		const root: Context = createContext("error");
		const admin: Context = root.addChild("admin");
		const specimen: ComponentInternalsImpl = new ComponentInternalsImpl(testComponent, template, {});
		specimen.bootstrap();
		specimen.setContext(admin);
		root.getProperties().set(`cydran.logging.admin.component-${specimen.getId()}.level`, "trace");

		expect((specimen.getLogger() as ContextLoggerImpl).getLevel()).toEqual("TRACE");
	});
});

describe("ComponentInternalsImpl mediators", () => {
	function createInternals(): ComponentInternalsImpl {
		const specimen: ComponentInternalsImpl = new ComponentInternalsImpl(testComponent, template, {});
		specimen.bootstrap();

		return specimen;
	}

	function candidateCount(specimen: ComponentInternalsImpl): number {
		let count: number = 0;
		specimen.requestDigestionCandidates({
			add: (key: string, candidates: unknown[]) => {
				count = candidates.length;
			}
		} as unknown as DigestionCandidateConsumer);

		return count;
	}

	test("the same expression and reducer share one mediator", () => {
		const specimen: ComponentInternalsImpl = createInternals();

		expect(specimen.mediate("m().testItems", asString)).toBe(specimen.mediate("m().testItems", asString));
	});

	test("surrounding whitespace doesn't make another mediator", () => {
		const specimen: ComponentInternalsImpl = createInternals();

		expect(specimen.mediate("  m().testItems ", asString)).toBe(specimen.mediate("m().testItems", asString));
	});

	test("no reducer is the same as asIdentity", () => {
		const specimen: ComponentInternalsImpl = createInternals();

		expect(specimen.mediate("m().testItems")).toBe(specimen.mediate("m().testItems", asIdentity));
	});

	test("another reducer gets another mediator", () => {
		const specimen: ComponentInternalsImpl = createInternals();

		expect(specimen.mediate("m().testItems", asString)).not.toBe(specimen.mediate("m().testItems", asBoolean));
	});

	test("another component gets another mediator", () => {
		expect(createInternals().mediate("m().testItems", asString)).not.toBe(createInternals().mediate("m().testItems", asString));
	});

	test("asking again doesn't add digestion candidates", () => {
		const specimen: ComponentInternalsImpl = createInternals();
		specimen.mediate("m().testItems");
		const before: number = candidateCount(specimen);

		for (let i = 0; i < 50; i++) {
			specimen.mediate("m().testItems");
		}

		expect(before).toEqual(1);
		expect(candidateCount(specimen)).toEqual(before);
	});
});

class CountingComponent extends Component {

	public count: number = 0;

	constructor() {
		super("<div><p>x</p></div>");
	}

	public onCount(): void {
		// Watched only to make the mediator evaluate
	}

}

describe("ComponentInternalsImpl mediators created after mount", () => {
	let stage: StageImpl = null;

	beforeEach(() => {
		document.body.innerHTML = "<div id='app'></div>";
		stage = new StageImpl("#app", { "cydran.startup.synchronous": true });
		stage.start();
	});

	afterEach(() => {
		stage.$release();
	});

	function internalsOf(component: CountingComponent): ComponentInternalsImpl {
		return (component as unknown as { ____internal$$cydran____: ComponentInternalsImpl }).____internal$$cydran____;
	}

	function watchedMediator(component: CountingComponent): MediatorImpl<unknown> {
		const mediator: MediatorImpl<unknown> = internalsOf(component).mediate("m().count") as MediatorImpl<unknown>;
		mediator.watch(component, "onCount");

		return mediator;
	}

	test("a mediator created after mount is evaluated", () => {
		const component: CountingComponent = new CountingComponent();
		stage.setComponent(component);
		const mediator: MediatorImpl<unknown> = watchedMediator(component);

		expect(mediator.evaluate()).toBe(false);

		component.count = 5;

		expect(mediator.evaluate()).toBe(true);
	});

	test("a mediator created before mount is mounted once", () => {
		const component: CountingComponent = new CountingComponent();
		const mediator: MediatorImpl<unknown> = watchedMediator(component);
		const tell = jest.spyOn(mediator, "tell");
		stage.setComponent(component);
		component.count = 5;

		expect(tell.mock.calls.filter((call) => call[0] === MediatorTransitions.MOUNT).length).toEqual(1);
		expect(mediator.evaluate()).toBe(true);
	});

	test("a mediator created after unmount is evaluated only after the next mount", () => {
		const component: CountingComponent = new CountingComponent();
		stage.setComponent(component);
		stage.setComponent(null);
		const mediator: MediatorImpl<unknown> = watchedMediator(component);
		component.count = 5;

		expect(mediator.evaluate()).toBe(false);

		stage.setComponent(component);
		component.count = 6;

		expect(mediator.evaluate()).toBe(true);
	});
});

describe("ComponentInternalsImpl scope functions before initialization", () => {
	let stage: StageImpl = null;

	beforeEach(() => {
		document.body.innerHTML = "<div id='app'></div>";
		stage = new StageImpl("#app", { "cydran.startup.synchronous": true });
		stage.start();
	});

	afterEach(() => {
		stage.$release();
	});

	class EarlyComponent extends Component {

		public value: number = 7;

		public model: unknown;

		public item: unknown;

		constructor() {
			super("<div></div>");
			this.model = this.$c().evaluate("m().value");
			this.item = this.$c().evaluate("v()");
		}

	}

	test("m() reads the component in its constructor", () => {
		expect(new EarlyComponent().model).toEqual(7);
	});

	test("v() is the empty item in the constructor", () => {
		expect(new EarlyComponent().item).toEqual({});
	});

	test("m() still reads the component after it is mounted", () => {
		const component: EarlyComponent = new EarlyComponent();
		stage.setComponent(component);
		component.value = 9;

		expect(component.$c().evaluate("m().value")).toEqual(9);
	});
});

describe("ComponentInternalsImpl component messaging", () => {
	let stage: StageImpl = null;

	let received: string[] = [];

	class Node extends Component {

		public label: string;

		constructor(label: string) {
			super('<div><c-region name="a"></c-region><c-series name="s"></c-series></div>');
			this.label = label;
			this.$c().onMessage("ping").forChannel("test").invoke("onPing");
		}

		public onPing(payload: unknown): void {
			received.push(`${this.label}:${payload}`);
		}

	}

	interface Tree {

		app: Node;

		child: Node;

		grandchild: Node;

		member: Node;

	}

	/** app -> region a: child -> region a: grandchild; app -> series s: member */
	function createTree(): Tree {
		const tree: Tree = {
			app: new Node("app"),
			child: new Node("child"),
			grandchild: new Node("grandchild"),
			member: new Node("member")
		};
		stage.setComponent(tree.app);
		tree.app.$c().regions().set("a", tree.child);
		tree.child.$c().regions().set("a", tree.grandchild);
		tree.app.$c().forSeries("s").insertLast(tree.member);
		received = [];

		return tree;
	}

	function send(sender: Node, propagation: ToComponents): string[] {
		sender.$c().send("ping", "x").onChannel("test").toComponents(propagation);

		return received.slice().sort();
	}

	beforeEach(() => {
		received = [];
		document.body.innerHTML = "<div id='app'></div>";
		stage = new StageImpl("#app", { "cydran.startup.synchronous": true });
		stage.start();
	});

	afterEach(() => {
		stage.$release();
	});

	test("PARENT reaches the parent only", () => {
		const tree: Tree = createTree();

		expect(send(tree.grandchild, ToComponents.PARENT)).toEqual(["child:x"]);
	});

	test("PARENT of the stage's component reaches nothing", () => {
		const tree: Tree = createTree();

		expect(send(tree.app, ToComponents.PARENT)).toEqual([]);
	});

	test("PARENTS reaches every ancestor up to the stage's component", () => {
		const tree: Tree = createTree();

		expect(send(tree.grandchild, ToComponents.PARENTS)).toEqual(["app:x", "child:x"]);
	});

	test("IMMEDIATE_CHILDREN reaches region and series children only", () => {
		const tree: Tree = createTree();

		expect(send(tree.app, ToComponents.IMMEDIATE_CHILDREN)).toEqual(["child:x", "member:x"]);
	});

	test("DESCENDANTS reaches every descendant but not the sender", () => {
		const tree: Tree = createTree();

		expect(send(tree.app, ToComponents.DESCENDANTS)).toEqual(["child:x", "grandchild:x", "member:x"]);
	});

	test("ROOT reaches the stage's component", () => {
		const tree: Tree = createTree();

		expect(send(tree.grandchild, ToComponents.ROOT)).toEqual(["app:x"]);
	});

	test("ROOT from the stage's component reaches itself", () => {
		const tree: Tree = createTree();

		expect(send(tree.app, ToComponents.ROOT)).toEqual(["app:x"]);
	});

	test("GLOBALLY reaches every component once, the sender included", () => {
		const tree: Tree = createTree();

		expect(send(tree.grandchild, ToComponents.GLOBALLY)).toEqual(["app:x", "child:x", "grandchild:x", "member:x"]);
	});

	test("a component outside any container is its own root", () => {
		const tree: Tree = createTree();
		const loose: Node = new Node("loose");
		tree.app.$c().forSeries("s").insertLast(loose);
		tree.app.$c().forSeries("s").remove(loose);
		received = [];
		loose.$c().send("ping", "x").onChannel("test").toComponents(ToComponents.ROOT);

		expect(received).toEqual(["loose:x"]);
	});

	test("startFrom with a component scope throws and delivers nothing", () => {
		const tree: Tree = createTree();
		const internals: ComponentInternalsImpl = (tree.child as unknown as { ____internal$$cydran____: ComponentInternalsImpl })
			.____internal$$cydran____;

		expect(() => internals.sendToComponents(ToComponents.PARENT, "test", "ping", "x", "some/path")).toThrow(
			IllegalArgumentError
		);
		expect(() => internals.sendToComponents(ToComponents.PARENT, "test", "ping", "x", "some/path")).toThrow(
			"startFrom is not supported with ToComponents.PARENT"
		);
		expect(received).toEqual([]);
	});
});

class MountingComponent extends Component {

	public state: string = "constructed";

	constructor() {
		super("<p>{{m().state}}</p>");
	}

	public onMount(): void {
		this.state = "mounted";
	}

}

class InheritingMountingComponent extends MountingComponent {}

class DefaultMountComponent extends Component {

	constructor() {
		super("<p>default</p>");
	}

}

describe("ComponentInternalsImpl mount digest", () => {
	let stage: StageImpl = null;

	beforeEach(() => {
		document.body.innerHTML = "<div id='app'></div>";
		stage = new StageImpl("#app", { "cydran.startup.synchronous": true });
		stage.start();
	});

	afterEach(() => {
		stage.$release();
	});

	function internalsOf(component: Component): ComponentInternalsImpl {
		return (component as unknown as { ____internal$$cydran____: ComponentInternalsImpl }).____internal$$cydran____;
	}

	/** Records the order of the component's hook, its digests, and the enabling of its intervals. */
	function recordMount(component: Component): string[] {
		const order: string[] = [];
		const internals: ComponentInternalsImpl = internalsOf(component);
		const intervals: { enable: () => void } = (internals as unknown as { intervals: { enable: () => void } }).intervals;
		const hook: () => void = component.onMount;
		jest.spyOn(component, "onMount").mockImplementation(() => {
			order.push("onMount");
			hook.call(component);
		});
		jest.spyOn(internals, "digest").mockImplementation(() => {
			order.push("digest");
		});
		jest.spyOn(intervals, "enable").mockImplementation(() => {
			order.push("intervals");
		});

		return order;
	}

	test("a component with its own onMount() is digested after it and before its intervals are enabled", () => {
		const component: MountingComponent = new MountingComponent();
		const order: string[] = recordMount(component);
		stage.setComponent(component);

		expect(order).toEqual(["onMount", "digest", "intervals"]);
	});

	test("an inherited onMount() counts as the component's own", () => {
		const component: InheritingMountingComponent = new InheritingMountingComponent();
		jest.spyOn(internalsOf(component), "digest");
		stage.setComponent(component);

		expect(internalsOf(component).digest).toHaveBeenCalledTimes(1);
	});

	test("a component with the default onMount() isn't digested at mount", () => {
		const component: DefaultMountComponent = new DefaultMountComponent();
		jest.spyOn(internalsOf(component), "digest");
		stage.setComponent(component);

		expect(internalsOf(component).digest).not.toHaveBeenCalled();
	});

	test("the mount digest shows what onMount() set", () => {
		const component: MountingComponent = new MountingComponent();
		stage.setComponent(component);

		expect(document.querySelector("#app p").textContent).toEqual("mounted");
	});
});

describe("ComponentInternalsImpl holder", () => {
	interface RecordingHolder extends ComponentHolder {

		calls: string[];

	}

	function createHolder(name: string): RecordingHolder {
		const calls: string[] = [];

		return {
			calls: calls,
			guardRemoval: (component: Nestable) => {
				calls.push(`${name}:guard:${component === testComponent}`);
			},
			removeHeld: (component: Nestable) => {
				calls.push(`${name}:remove:${component === testComponent}`);
			}
		};
	}

	let specimen: ComponentInternalsImpl;

	beforeEach(() => {
		specimen = new ComponentInternalsImpl(testComponent, template, {});
	});

	test("guardMove and leaveHolder do nothing without a holder", () => {
		const target: RecordingHolder = createHolder("target");

		expect(() => specimen.tell("guardMove", target)).not.toThrow();
		expect(() => specimen.tell("leaveHolder", target)).not.toThrow();
		expect(target.calls).toEqual([]);
	});

	test("guardMove and leaveHolder ask the recorded holder about its component", () => {
		const holder: RecordingHolder = createHolder("holder");
		const target: RecordingHolder = createHolder("target");
		specimen.tell("setHolder", holder);
		specimen.tell("guardMove", target);
		specimen.tell("leaveHolder", target);

		expect(holder.calls).toEqual(["holder:guard:true", "holder:remove:true"]);
		expect(target.calls).toEqual([]);
	});

	test("guardMove and leaveHolder do nothing when the target is the recorded holder", () => {
		const holder: RecordingHolder = createHolder("holder");
		specimen.tell("setHolder", holder);
		specimen.tell("guardMove", holder);
		specimen.tell("leaveHolder", holder);

		expect(holder.calls).toEqual([]);
	});

	test("setHolder with null forgets the holder", () => {
		const holder: RecordingHolder = createHolder("holder");
		specimen.tell("setHolder", holder);
		specimen.tell("setHolder", null);
		specimen.tell("leaveHolder", createHolder("target"));

		expect(holder.calls).toEqual([]);
	});

	test("an error from guardRemoval reaches the caller", () => {
		const holder: ComponentHolder = {
			guardRemoval: () => {
				throw new Error("locked");
			},
			removeHeld: () => {
				// Not reached
			}
		};
		specimen.tell("setHolder", holder);

		expect(() => specimen.tell("guardMove", createHolder("target"))).toThrow("locked");
	});
});
