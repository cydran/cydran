/*
 * Copyright (c) 2018-2026 The Cydran Team <https://cydran.io/>
 * SPDX-License-Identifier: MIT
 *
 * This file is part of Cydran and is licensed under the MIT License.
 * See the LICENSE file in the package root for details.
 */

import { afterEach, beforeEach, describe, expect, test } from "@jest/globals";
import { assertNullGuarded } from "test/TestUtils";
import GlobalContextImpl from "context/GlobalContextImpl";
import Logger from "log/Logger";
import DigestableSource from "behavior/DigestableSource";
import { UnsupportedOperationError } from "error/Errors";

const INV_ID: string = "Invalid /id!";

describe("GlobalContextImpl.promote()", () => {
	let specimen: GlobalContextImpl = null;

	beforeEach(() => {
		specimen = new GlobalContextImpl();
	});

	afterEach(() => {
		specimen = null;
	});

	test("throws UnsupportedOperationError and registers nothing", () => {
		specimen.registerConstant("thing", "value");

		expect(() => specimen.promote("thing")).toThrow(UnsupportedOperationError);
		expect(() => specimen.promote("thing", "renamed")).toThrow("The global context has no parent to promote into");
		expect(specimen.hasRegistration("renamed")).toBe(false);
	});

	test("null id - fails with the id validation error first", () => {
		assertNullGuarded("id", () => specimen.promote(null));
	});

	test("invalid id - fails with the id validation error first", () => {
		assertNullGuarded("id must be valid", () => specimen.promote(INV_ID), "ValidationError");
	});

	test("invalid override id - fails with the id validation error first", () => {
		assertNullGuarded("overrideId must be valid", () => specimen.promote("thing", INV_ID), "ValidationError");
	});
});

describe("GlobalContextImpl digester loggers", () => {
	function loggerOf(target: unknown): Logger {
		return (target as { logger: Logger }).logger;
	}

	test("the digester logger is keyed digester and labeled Digester", () => {
		const source: DigestableSource = {} as DigestableSource;
		const logger: Logger = loggerOf(new GlobalContextImpl().getObject("cydranDigester", source, "0-0-1", "Sample", 100));

		expect(logger.getKey()).toEqual("digester");
		expect(logger.getLabel()).toEqual("Digester");
	});

	test("the segment digester logger is keyed segment-digester and labeled SegmentDigester", () => {
		const logger: Logger = loggerOf(new GlobalContextImpl().getObject("cydranSegmentDigester"));

		expect(logger.getKey()).toEqual("segment-digester");
		expect(logger.getLabel()).toEqual("SegmentDigester");
	});
});
