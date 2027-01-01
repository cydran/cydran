/*
 * Copyright (c) 2018-2027 The Cydran Team <https://cydran.io/>
 * SPDX-License-Identifier: MIT
 *
 * This file is part of Cydran and is licensed under the MIT License.
 * See the LICENSE file in the package root for details.
 */

import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

interface ProcessFailure {

	stdout?: string;

	stderr?: string;

}

// Playwright's globalSetup: type-checks the sandbox before any test runs. It runs whether Playwright starts the dev
// server or reuses one that is already running, so a type error fails the run at once with tsc's errors (file, line,
// and message) instead of every test failing behind Vite's error overlay.
function typecheck(): void {
	const root: string = fileURLToPath(new URL("../..", import.meta.url));
	const require: NodeJS.Require = createRequire(import.meta.url);
	const tsc: string = path.join(path.dirname(require.resolve("typescript/package.json")), "bin", "tsc");

	try {
		execFileSync(process.execPath, [tsc, "--noEmit", "--pretty", "false", "-p", path.join(root, "tsconfig.json")], {
			cwd: root,
			encoding: "utf8",
			stdio: "pipe"
		});
	} catch (error: unknown) {
		const failure: ProcessFailure = error as ProcessFailure;
		const output: string = `${failure.stdout ?? ""}${failure.stderr ?? ""}`.trim();

		throw new Error(`The sandbox has type errors, so no test was run. Fix them and run again.\n\n${output}`);
	}
}

export default typecheck;
