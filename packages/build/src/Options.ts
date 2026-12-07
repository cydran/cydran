import { requireNotNull } from "./Utils.js";

const OPTION_PREFIX: string = "--";

const VALUE_SEPARATOR: string = "=";

/** One option as given: its name, and its value when it was given as --name=value (null otherwise). */
interface GivenOption {

	name: string;

	value: string;

}

function parseOption(text: string): GivenOption {
	const body: string = text.indexOf(OPTION_PREFIX) === 0 ? text.substring(OPTION_PREFIX.length) : text;
	const separator: number = body.indexOf(VALUE_SEPARATOR);
	let option: GivenOption = null;

	if (separator === -1) {
		option = { name: body, value: null };
	} else {
		option = { name: body.substring(0, separator), value: body.substring(separator + 1) };
	}

	return option;
}

class Options {

	private values: string[];

	constructor(values: string[]) {
		this.values = requireNotNull(values, "values");
	}

	/** Whether the option was given without a value, as --name. */
	public has(name: string): boolean {
		requireNotNull(name, "name");

		return this.values.indexOf(OPTION_PREFIX + name) !== -1;
	}

	/** The value of an option given as --name=value (the last one if given more than once), or null. */
	public getValue(name: string): string {
		requireNotNull(name, "name");

		let value: string = null;

		for (const text of this.values) {
			const option: GivenOption = parseOption(text);

			if (option.name === name && option.value !== null && text.indexOf(OPTION_PREFIX) === 0) {
				value = option.value;
			}
		}

		return value;
	}

	/**
	 * The options given that are neither a supported flag nor a supported valued option, as given. Each is reported
	 * once per occurrence.
	 */
	public getUnsupported(supportedNames: string[], valueNames: string[] = []): string[] {
		requireNotNull(supportedNames, "supportedNames");
		requireNotNull(valueNames, "valueNames");

		return this.values.filter((text) => {
			const name: string = parseOption(text).name;

			return text.indexOf(OPTION_PREFIX) !== 0 || (supportedNames.indexOf(name) === -1 && valueNames.indexOf(name) === -1);
		});
	}

	/** The supported flags that were given a value (--yes=true). */
	public getFlagsWithValue(supportedNames: string[]): string[] {
		requireNotNull(supportedNames, "supportedNames");

		return this.values
			.map((text) => parseOption(text))
			.filter((option) => option.value !== null && supportedNames.indexOf(option.name) !== -1)
			.map((option) => option.name);
	}

	/** The supported valued options that were given without a value (--name). */
	public getValuesMissing(valueNames: string[]): string[] {
		requireNotNull(valueNames, "valueNames");

		return this.values
			.map((text) => parseOption(text))
			.filter((option) => option.value === null && valueNames.indexOf(option.name) !== -1)
			.map((option) => option.name);
	}

}

export default Options;
