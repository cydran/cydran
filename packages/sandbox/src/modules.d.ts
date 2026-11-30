/*
 * Copyright (c) 2018-2026 The Cydran Team <https://cydran.io/>
 * SPDX-License-Identifier: MIT
 *
 * This file is part of Cydran and is licensed under the MIT License.
 * See the LICENSE file in the package root for details.
 */

// Declarations for the dependencies that publish no types. Only what the sandbox uses is declared.

declare module "navigo" {
	type RouteHandler = (...routerArguments: unknown[]) => void;

	class Navigo {

		constructor(root: string, useHash: boolean, hash: string);

		on(routes: Record<string, RouteHandler>): Navigo;

		notFound(handler: RouteHandler): Navigo;

		resolve(): void;

	}

	export default Navigo;
}

declare module "markdown" {
	export const markdown: {
		toHTML(source: string): string;
	};
}
