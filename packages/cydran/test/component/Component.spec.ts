/*
 * Copyright (c) 2018-2026 The Cydran Team <https://cydran.io/>
 * SPDX-License-Identifier: MIT
 *
 * This file is part of Cydran and is licensed under the MIT License.
 * See the LICENSE file in the package root for details.
 */

import { assertNoErrorThrown, assertNullGuarded, assertThrown } from "test/TestUtils";
import { Context } from "context/Context";
import Component from "component/Component";
import ScopeImpl from "scope/ScopeImpl";
import ComponentOptions from "component/ComponentOptions";
import GlobalContextImpl from "context/GlobalContextImpl";
import { describe, test, expect } from "@jest/globals";
import { ToContexts } from "CydranConstants";
import { InvalidTypeError, UnknownMethodError } from "error/Errors";

const context: Context = new GlobalContextImpl();

const EVENT_LOG: string[] = [];

class EventLogger {

	private log: string[];

	constructor() {
		this.log = [];
		// HooksImpl.INSTANCE.getDigestionCycleStartHooks().add((component) => this.getLog().push("Digested: " + component.getId()));
	}

	public reset(): void {
		this.log = [];
	}

	protected logEvent(text: string): void {
		this.log.push(text);
	}

	public getLog(): string[] {
		return this.log;
	}

}

const EVENT_LOGGER: EventLogger = new EventLogger();

class RegionAtRootComponent extends Component {

	constructor() {
		super("<script type='cydran/region'></script>");
	}

}

const ROOT_TEMPLATE: string = "<div></div>";

class TestComponent extends Component {

	private barCount: number;

	private bazCount: number;

	constructor() {
		super(ROOT_TEMPLATE);
		this.barCount = 0;
		this.bazCount = 0;
		this.$c().onMessage("bar").forChannel("foo").invoke("onBar");
		this.$c().onMessage("baz").forChannel("foo").invoke("onBaz");
	}

	public onBar(): void {
		this.barCount++;
	}

	public onBaz(): void {
		this.bazCount++;
	}

	public getBarCount(): number {
		return this.barCount;
	}

	public getBazCount(): number {
		return this.bazCount;
	}

}

class SimpleComponent extends Component {

	constructor(template: string, options?: ComponentOptions) {
		super(template, options);
	}

}

describe("Component", () => {
	test("Component - Fails with an exception when script used at top level of template", () => {
		let thrown: Error = null as unknown as Error;
		let specimen: Component = null;

		try {
			specimen = new RegionAtRootComponent();
			specimen.$c().tell("setParentContext", new GlobalContextImpl().createChild());
		} catch (e) {
			thrown = e as Error;
		}

		expect(thrown).not.toBeNull();
		expect(thrown.message).toEqual(
			"Component template must not use a script tag as top-level element in component RegionAtRootComponent"
		);
		expect(thrown.name).toEqual("TemplateError");
	});

	test("Component - Correct listeners executed", () => {
		const component: TestComponent = new TestComponent();
		component.$c().send("bar", {}).onChannel("foo").toSelf();
		component.$c().send("bar", {}).onChannel("foo").toSelf();
		component.$c().send("baz", {}).onChannel("foo").toSelf();
		component.$c().send("baz", {}).onChannel("foo").toSelf();
		expect(component.getBarCount()).toEqual(2);
		expect(component.getBazCount()).toEqual(2);
	});

	test("Component - null ComponentOptions - component still knows its name", () => {
		const specimen: Component = new SimpleComponent("<div></div>");
		expect(specimen.$c().getName()).toEqual(SimpleComponent.name);
	});

	test("Component - with ComponentOptions - component takes name from options", () => {
		const newOpts: ComponentOptions = { name: "WhackySacky" };
		const specimen: Component = new SimpleComponent("<div></div>", newOpts);
		expect(specimen.$c().getName()).toEqual(newOpts.name);
	});

	test("Component - with ComponentOptions - component derives name without a name in options", () => {
		const newOpts: ComponentOptions = {};
		const specimen: Component = new SimpleComponent("<div></div>", newOpts);
		expect(specimen.$c().getName()).toEqual(SimpleComponent.name);
	});

	test("Component - Constructor() - null template", () => {
		assertNullGuarded("template", () => new SimpleComponent(null as unknown as string));
	});

	test("Component - Constructor() - non-string template", () => {
		let thrown: Error = null as unknown as Error;
		let specimen: Component = null;

		try {
			specimen = new SimpleComponent({} as string);
		} catch (e) {
			thrown = e as Error;
		}

		expect(thrown).not.toBeNull();
		expect("TemplateError").toEqual(thrown.name);
		expect("Template must be a string, HTMLElement, or Renderer - object").toEqual(thrown.message);
	});

	test('Component - setChild("<invalid_name>") - catch error', () => {
		expect(() => new TestComponent().$c().regions().set("bubba", new SimpleComponent(ROOT_TEMPLATE))).toThrow();
	});

	test("Component - setChild() - null name", () => {
		assertThrown(
			"Component is not ready for action continuations. Ensure that the component is ready before invoking actions.",
			() => new TestComponent().$c().regions().set(null, new SimpleComponent(ROOT_TEMPLATE)),
			"ComponentReadinessError"
		);
	});

	test("Component - setByObjectId() - null name", () => {
		assertThrown(
			"Component is not ready for action continuations. Ensure that the component is ready before invoking actions.",
			() => new TestComponent().$c().regions().setByObjectId(null, "componentName"),
			"ComponentReadinessError"
		);
	});

	test("Component - setByObjectId() - null componentId", () => {
		assertThrown(
			"Component is not ready for action continuations. Ensure that the component is ready before invoking actions.",
			() => new TestComponent().$c().regions().setByObjectId("name", null),
			"ComponentReadinessError"
		);
	});

	test("Component - metadata().get() - null name", () => {
		assertNullGuarded("name", () => new SimpleComponent(ROOT_TEMPLATE).$c().metadata().get(null));
	});

	test("Component - metadata().has() - null name", () => {
		assertNullGuarded("name", () => new SimpleComponent(ROOT_TEMPLATE).$c().metadata().has(null));
	});

	test("Component - getPrefix()", () => {
		const prefix = "custom-prefix";
		const instance = new SimpleComponent(ROOT_TEMPLATE, { prefix: prefix });

		expect(prefix).toEqual(instance.$c().getPrefix());
	});

	test("Component - getScope()", () => {
		const prefix = "custom-prefix";
		const instance = new SimpleComponent(ROOT_TEMPLATE, { prefix: prefix });
		const result = instance.$c().scope();
		expect(result).toBeInstanceOf(ScopeImpl);
	});

	test("Component - getParent() - null", () => {
		expect(new SimpleComponent(ROOT_TEMPLATE).$c().getParent()).toBeNull();
	});

	test("Component - hasRegion() - null name", () => {
		assertThrown(
			"Component is not ready for action continuations. Ensure that the component is ready before invoking actions.",
			() => new SimpleComponent(ROOT_TEMPLATE).$c().regions().has(null),
			"ComponentReadinessError"
		);
	});

	test("Component - getObject() - null id", () => {
		assertNullGuarded("path", () => new SimpleComponent(ROOT_TEMPLATE).$c().getObject(null));
	});

	test("Component - send() - null channelName", () => {
		assertNullGuarded("channelName", () =>
			new SimpleComponent(ROOT_TEMPLATE).$c().send("messageName", "payload").onChannel(null).toSelf());
	});

	test("Component - send() - null messageName", () => {
		assertNullGuarded("messageName", () =>
			new SimpleComponent(ROOT_TEMPLATE).$c().send(null, "payload").onChannel("channelName").toSelf());
	});

	test("Component - send() - null payload", () => {
		assertNoErrorThrown(() =>
			new SimpleComponent(ROOT_TEMPLATE).$c().send("messageName", null).onChannel("channelName").toSelf());
	});

	test("Component - send() - omitted payload", () => {
		assertNoErrorThrown(() => new SimpleComponent(ROOT_TEMPLATE).$c().send("messageName").onChannel("channelName").toSelf());
	});

	test("Component - send() - null channelName", () => {
		assertNullGuarded("channelName", () =>
			new TestComponent().$c().send("messageName", "payload").onChannel(null).toContexts(ToContexts.CONTEXT));
	});

	test("Component - send() - null messageName", () => {
		assertNullGuarded("messageName", () =>
			new TestComponent().$c().send(null, "payload").onChannel("channelName").toContexts(ToContexts.CONTEXT));
	});

	test("Component - broadcast() - null payload", () => {
		assertNoErrorThrown(() => {
			const component = new TestComponent();
			component.setContext(new GlobalContextImpl().createChild());
			component.$c().send("messageName", null).onChannel("channelName").toContexts(ToContexts.CONTEXT);
		});
	});

	test("Component - broadcast() - omitted payload", () => {
		assertNoErrorThrown(() => {
			const component = new TestComponent();
			component.setContext(new GlobalContextImpl().createChild());
			component.$c().send("messageName").onChannel("channelName").toContexts(ToContexts.CONTEXT);
		});
	});

	test("Component - send globally - null channelName", () => {
		assertNullGuarded("channelName", () =>
			new TestComponent().$c().send("messageName", "payload").onChannel(null).toContexts(ToContexts.GLOBALLY));
	});

	test("Component - send globally - null messageName", () => {
		assertNullGuarded("messageName", () =>
			new TestComponent().$c().send(null, "payload").onChannel("channelName").toContexts(ToContexts.GLOBALLY));
	});

	test("Component - send globally - null payload", () => {
		assertNoErrorThrown(() => {
			const component = new TestComponent();
			component.setContext(new GlobalContextImpl().createChild());
			component.$c().send("messageName", null).onChannel("channelName").toContexts(ToContexts.GLOBALLY);
		});
	});

	test("Component - sendGlobally() - omitted payload", () => {
		assertNoErrorThrown(() => {
			const component = new TestComponent();
			component.setContext(new GlobalContextImpl().createChild());
			component.$c().send("messageName").onChannel("channelName").toContexts(ToContexts.GLOBALLY);
		});
	});

	test("Component - on() - null messageName", () => {
		assertNullGuarded("messageName", () => new TestComponent().$c().onMessage(null));
	});

	test("Component - onMessage().forChannel() - null channelName", () => {
		assertNullGuarded("channelName", () => new TestComponent().$c().onMessage("messageName").forChannel(null));
	});

	test("Component - on().forChannel().invoke() - null name", () => {
		assertNullGuarded("name", () => new TestComponent().$c().onMessage("messageName").forChannel("channelName").invoke(null));
	});

	test("Component - on().invoke() - null name", () => {
		assertNullGuarded("name", () => new TestComponent().$c().onMessage("messageName").invoke(null));
	});

	test("Component - onExpressionValueChange() - null expression", () => {
		assertNullGuarded("expression", () => new TestComponent().$c().onExpressionValueChange(null));
	});

	test("Component - onExpressionValueChange().invoke() - null name", () => {
		assertNullGuarded("name", () => new TestComponent().$c().onExpressionValueChange("expression").invoke(null));
	});

	test("Component - onExpressionValueChange().invoke() - non-string name", () => {
		expect(() =>
			new TestComponent()
				.$c()
				.onExpressionValueChange("expression")
				.invoke(42 as unknown as string)).toThrow(InvalidTypeError);
	});

	test("Component - onExpressionValueChange().invoke() - unknown method", () => {
		expect(() => new TestComponent().$c().onExpressionValueChange("expression").invoke("noSuchMethod")).toThrow(
			UnknownMethodError
		);
	});

	test("Component - onExpressionValueChange().reducedBy() - null reducerFn", () => {
		assertNullGuarded("reducerFn", () => new TestComponent().$c().onExpressionValueChange("expression").reducedBy(null));
	});

	test("Digest frequency", () => {
		EVENT_LOGGER.reset();
		const component: Component = new SimpleComponent("<div></div>");
		component.$c().tell("setParentContext", context);
		expect(EVENT_LOGGER.getLog().length).toEqual(0);
	});
});
