import { spawn, type ChildProcess } from "node:child_process";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { defineConfig, type Plugin, type ViteDevServer } from "vite";
import checker from "vite-plugin-checker";

/**
 * Vite configuration for the Cydran sandbox.
 *
 * The dev server runs on localhost:8085, the port the Playwright suite and the README use. `strictPort` makes it
 * fail instead of moving to another port when 8085 is taken.
 *
 * Type errors are reported twice while the dev server runs, with no report shown twice in one place:
 * - vite-plugin-checker runs `tsc --watch` and prints each error in the terminal with a code frame, and shows it in
 *   its badge and drawer. `npm run build` runs `tsc` itself, so the checker is off for builds.
 * - typeErrorOverlay (below) runs its own `tsc --watch` and shows the errors in Vite's full-page error overlay, which
 *   covers the page and blocks it until the errors are fixed. It writes nothing to the terminal.
 */

interface TypeCheckError {

	file: string;

	line: number;

	column: number;

	code: string;

	message: string;

}

const ERROR_LINE: RegExp = /^(.+?)\((\d+),(\d+)\): error (TS\d+): (.*)$/;

const CONTINUATION_LINE: RegExp = /^\s+\S/;

const BATCH_START: RegExp = /(Starting compilation|File change detected)/;

const BATCH_END: RegExp = /Found \d+ errors?\b/;

const ANSI_ESCAPE: RegExp = /\x1b\[[0-9;]*[A-Za-z]/g;

function resolveTsc(): string {
	const require: NodeJS.Require = createRequire(import.meta.url);

	return path.join(path.dirname(require.resolve("typescript/package.json")), "bin", "tsc");
}

function codeFrame(root: string, error: TypeCheckError): string {
	let frame: string = "";

	try {
		const lines: string[] = readFileSync(path.resolve(root, error.file), "utf8").split(/\r?\n/);
		const first: number = Math.max(1, error.line - 2);
		const last: number = Math.min(lines.length, error.line + 2);
		const width: number = String(last).length;
		const rows: string[] = [];

		for (let current: number = first; current <= last; current++) {
			const marker: string = current === error.line ? ">" : " ";
			rows.push(`${marker} ${String(current).padStart(width)} | ${lines[current - 1]}`);

			if (current === error.line) {
				rows.push(`  ${" ".repeat(width)} | ${" ".repeat(error.column - 1)}^`);
			}
		}

		frame = rows.join("\n");
	} catch {
		frame = "";
	}

	return frame;
}

function toPayload(root: string, errors: TypeCheckError[]) {
	const first: TypeCheckError = errors[0];
	const count: string = errors.length === 1 ? "1 type error" : `${errors.length} type errors`;
	const listing: string = errors.map((error) => `${error.file}:${error.line}:${error.column} ${error.code}: ${error.message}`).join("\n");

	return {
		type: "error" as const,
		err: {
			message: `${count}\n\n${listing}`,
			stack: "",
			plugin: "typescript",
			id: path.resolve(root, first.file),
			loc: { file: path.resolve(root, first.file), line: first.line, column: first.column },
			frame: codeFrame(root, first)
		}
	};
}

function typeErrorOverlay(): Plugin {
	return {
		name: "cydran-sandbox:type-error-overlay",
		apply: "serve",
		configureServer(server: ViteDevServer): void {
			const root: string = server.config.root;
			let errors: TypeCheckError[] = [];
			let pending: TypeCheckError[] = [];
			let checking: boolean = true;
			let partial: string = "";

			const showErrors = (): void => {
				if (errors.length > 0) {
					server.ws.send(toPayload(root, errors));
				}
			};

			const finishBatch = (): void => {
				const hadErrors: boolean = errors.length > 0;
				errors = pending;
				pending = [];
				checking = false;

				if (errors.length > 0) {
					showErrors();
				} else if (hadErrors) {
					// Vite has no message that only hides its overlay; a reload clears it.
					server.ws.send({ type: "full-reload" });
				}
			};

			const readLine = (rawLine: string): void => {
				const line: string = rawLine.replace(ANSI_ESCAPE, "");
				const match: RegExpMatchArray | null = line.match(ERROR_LINE);

				if (BATCH_START.test(line)) {
					checking = true;
					pending = [];
				} else if (match !== null) {
					pending.push({ file: match[1], line: Number(match[2]), column: Number(match[3]), code: match[4], message: match[5] });
				} else if (CONTINUATION_LINE.test(line) && pending.length > 0) {
					pending[pending.length - 1].message += "\n" + line.trim();
				} else if (BATCH_END.test(line)) {
					finishBatch();
				}
			};

			const tsc: ChildProcess = spawn(process.execPath, [resolveTsc(), "--noEmit", "--watch", "--pretty", "false"], {
				cwd: root,
				stdio: ["ignore", "pipe", "pipe"]
			});

			tsc.stdout?.setEncoding("utf8");
			tsc.stdout?.on("data", (chunk: string) => {
				const lines: string[] = (partial + chunk).split(/\r?\n/);
				partial = lines.pop() ?? "";
				lines.forEach(readLine);
			});

			tsc.on("error", (error: Error) => {
				server.config.logger.error(`[type-error-overlay] could not start tsc: ${error.message}`);
			});

			tsc.on("exit", (code: number | null, signal: NodeJS.Signals | null) => {
				if (signal === null) {
					server.config.logger.error(`[type-error-overlay] tsc exited (code ${code}); type errors no longer reach the overlay`);
				}
			});

			// A reloaded page or a new tab connects again; show it the current errors unless a check is still running.
			server.ws.on("connection", () => {
				if (!checking) {
					showErrors();
				}
			});

			const stop = (): void => {
				tsc.kill();
			};

			server.httpServer?.once("close", stop);
			process.once("exit", stop);
		}
	};
}

export default defineConfig({
	server: {
		host: "localhost",
		port: 8085,
		strictPort: true
	},
	plugins: [checker({ typescript: true, enableBuild: false }), typeErrorOverlay()]
});
