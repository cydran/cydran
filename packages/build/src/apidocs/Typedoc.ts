import { Application, TSConfigReader } from "typedoc";
import { requireNotNull } from "../Utils.js";

/**
 * Runs typedoc with the given options: convert, validate, then write the pages. Options come only from the given object
 * and the package's tsconfig.json; a typedoc.json or typedocOptions key in the package is not read. The output
 * directory is emptied and written only after the sources were converted and validated without errors.
 */
async function generate(options: any): Promise<void> {
	requireNotNull(options, "options");

	const app: Application = await Application.bootstrapWithPlugins(options, [new TSConfigReader()]);

	if (app.logger.hasErrors()) {
		throw new Error("Docs generation failed: invalid typedoc options");
	}

	const project = await app.convert();

	if (project === undefined) {
		throw new Error("Docs generation failed: the sources could not be converted");
	}

	app.validate(project);

	if (app.logger.hasErrors()) {
		throw new Error("Docs generation failed: the documentation did not validate");
	}

	await app.generateDocs(project, options["out"]);

	if (app.logger.hasErrors()) {
		throw new Error("Docs generation failed: the pages could not be written");
	}
}

export { generate };
