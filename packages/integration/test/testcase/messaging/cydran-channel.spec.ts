/*
 * Copyright (c) 2018-2026 The Cydran Team <https://cydran.io/>
 * SPDX-License-Identifier: MIT
 *
 * This file is part of Cydran and is licensed under the MIT License.
 * See the LICENSE file in the package root for details.
 */

import { CYDRAN_CHANNEL, Component, Events, Receiver, argumentsBuilder } from "@cydran/cydran";
import { afterEach, beforeEach, describe, expect, test } from "@jest/globals";
import { Harness } from "@cydran/testsupport";

class Kid extends Component {

	public parentAdded: number = 0;

	public nestingOnCydran: number = 0;

	public nestingOnDefault: number = 0;

	constructor() {
		super("<p>kid</p>");
		this.$c().onMessage(Events.AFTER_PARENT_ADDED).forChannel(CYDRAN_CHANNEL).invoke("onParentAdded");
		this.$c().onMessage(Events.COMPONENT_NESTING_CHANGED).forChannel(CYDRAN_CHANNEL).invoke("onNestingOnCydran");
		this.$c().onMessage(Events.COMPONENT_NESTING_CHANGED).invoke("onNestingOnDefault");
	}

	public onParentAdded(): void {
		this.parentAdded++;
	}

	public onNestingOnCydran(): void {
		this.nestingOnCydran++;
	}

	public onNestingOnDefault(): void {
		this.nestingOnDefault++;
	}

}

class Shell extends Component {

	public onCydran: string[] = [];

	public onDefault: string[] = [];

	public custom: unknown[] = [];

	constructor() {
		super('<div><c-region name="body"></c-region></div>');
		this.$c().onMessage(Events.AFTER_CHILD_ADDED).forChannel(CYDRAN_CHANNEL).invoke("onChildAddedOnCydran");
		this.$c().onMessage(Events.AFTER_CHILD_ADDED).invoke("onChildAddedOnDefault");
		this.$c().onMessage("custom").forChannel(CYDRAN_CHANNEL).invoke("onCustom");
	}

	public onChildAddedOnCydran(payload: { name: string }): void {
		this.onCydran.push(payload.name);
	}

	public onChildAddedOnDefault(payload: { name: string }): void {
		this.onDefault.push(payload.name);
	}

	public onCustom(payload: unknown): void {
		this.custom.push(payload);
	}

}

class DisposalWatcher {

	private receiver: Receiver;

	private disposals: number;

	constructor(receiver: Receiver) {
		this.receiver = receiver;
		this.disposals = 0;
		this.receiver.on(Events.CYDRAN_PREAPP_DISPOSAL).forChannel(CYDRAN_CHANNEL).invoke("onDisposal");
	}

	public onDisposal(): void {
		this.disposals++;
	}

	public getDisposals(): number {
		return this.disposals;
	}

}

describe("Cydran's messages on the cydran channel", () => {
	let harness: Harness<Shell>;

	beforeEach(() => {
		harness = new Harness<Shell>(() => new Shell(), { "cydran.logging.level": "WARN" });
		harness.registerSingleton("disposalWatcher", DisposalWatcher, argumentsBuilder().withReceiver().build());
		harness.start();
	});

	afterEach(() => {
		harness.stop();
	});

	test("the channel's name is cydran", () => {
		expect(CYDRAN_CHANNEL).toEqual("cydran");
	});

	test("a component event reaches a subscription on the cydran channel and not one without a channel", () => {
		const shell: Shell = harness.getComponent();
		shell.$c().regions().set("body", new Kid());

		expect(shell.onCydran).toEqual(["body"]);
		expect(shell.onDefault).toEqual([]);
	});

	test("a parent event reaches a subscription on the cydran channel", () => {
		const kid: Kid = new Kid();
		harness.getComponent().$c().regions().set("body", kid);

		expect(kid.parentAdded).toEqual(1);
	});

	test("the nesting change reaches a child on the cydran channel only", () => {
		const kid: Kid = new Kid();
		harness.getComponent().$c().regions().set("body", kid);

		expect(kid.nestingOnCydran).toBeGreaterThan(0);
		expect(kid.nestingOnDefault).toEqual(0);
	});

	test("an app message without a channel doesn't reach a subscription on the cydran channel", () => {
		const shell: Shell = harness.getComponent();
		shell.$c().send(Events.AFTER_CHILD_ADDED, { name: "x" }).toSelf();

		expect(shell.onCydran).toEqual([]);
		expect(shell.onDefault).toEqual(["x"]);
	});

	test("an app message on the cydran channel is delivered", () => {
		const shell: Shell = harness.getComponent();
		shell.$c().send("custom", 7).onChannel(CYDRAN_CHANNEL).toSelf();

		expect(shell.custom).toEqual([7]);
	});

	test("releasing the stage sends the disposal message on the cydran channel", () => {
		const watcher: DisposalWatcher = harness.getContext().getObject("disposalWatcher");
		harness.stop();

		expect(watcher.getDisposals()).toEqual(1);
	});
});
