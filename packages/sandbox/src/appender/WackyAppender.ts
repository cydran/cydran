/*
 * Copyright (c) 2018-2026 The Cydran Team <https://cydran.io/>
 * SPDX-License-Identifier: MIT
 *
 * This file is part of Cydran and is licensed under the MIT License.
 * See the LICENSE file in the package root for details.
 */

import type { Appender } from "@cydran/cydran";

function randomCaps(str: string): string {
	// Split the string into an array of characters
	let chars = str.split("");

	// Map through each character and randomly decide to capitalize it
	chars = chars.map((char: string) => {
		// Generate a random number (0 or 1)
		const random = Math.floor(Math.random() * 2);
		// If 0, return lowercase; if 1, return uppercase
		return random === 0 ? char.toLowerCase() : char.toUpperCase();
	});

	// Join the characters back into a string and return
	return chars.join("");
}

class WackyAppender implements Appender {

	public getId(): string {
		return "id";
	}

	public getAlias(): string {
		return "Wacky";
	}

	// eslint-disable-next-line @typescript-eslint/no-unused-vars
	public trace(_label: string, message: string, _error?: Error, _moreArgs?: unknown[]): void {
		console.log("Trace: " + randomCaps(message));
	}

	// eslint-disable-next-line @typescript-eslint/no-unused-vars
	public debug(_label: string, message: string, _error?: Error, _moreArgs?: unknown[]): void {
		console.log("Debug: " + randomCaps(message));
	}

	// eslint-disable-next-line @typescript-eslint/no-unused-vars
	public info(_label: string, message: string, _error?: Error, _moreArgs?: unknown[]): void {
		console.log("Info: " + randomCaps(message));
	}

	// eslint-disable-next-line @typescript-eslint/no-unused-vars
	public warn(_label: string, message: string, _error?: Error, _moreArgs?: unknown[]): void {
		console.log("Warn: " + randomCaps(message));
	}

	// eslint-disable-next-line @typescript-eslint/no-unused-vars
	public error(_label: string, message: string, _error?: Error, _moreArgs?: unknown[]): void {
		console.log("Error: " + randomCaps(message));
	}

	// eslint-disable-next-line @typescript-eslint/no-unused-vars
	public fatal(_label: string, message: string, _error?: Error, _moreArgs?: unknown[]): void {
		console.log("Fatal: " + randomCaps(message));
	}

}

export default WackyAppender;
