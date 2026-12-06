/*
 * Copyright (c) 2018-2026 The Cydran Team <https://cydran.io/>
 * SPDX-License-Identifier: MIT
 *
 * This file is part of Cydran and is licensed under the MIT License.
 * See the LICENSE file in the package root for details.
 */

import { describe, expect, test } from "@jest/globals";
import "context/GlobalContextImpl";
import StageImpl from "stage/StageImpl";
import LoggerImpl from "log/LoggerImpl";

describe("StageInternalsImpl", () => {
	test("logger is keyed stage, labeled Stage, and reads the stage's properties", () => {
		document.body.innerHTML = "<div id='app'></div>";
		const stage: StageImpl = new StageImpl("#app", { "cydran.logging.level": "error", "cydran.logging.stage.level": "info" });
		const logger: LoggerImpl = (stage as unknown as { internals: { logger: LoggerImpl } }).internals.logger;

		expect(logger.getKey()).toEqual("stage");
		expect(logger.getLabel()).toEqual("Stage");
		expect(logger.getLevel()).toEqual("INFO");
	});
});
