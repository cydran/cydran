import { checkbox, confirm, input, select } from "@inquirer/prompts";

/** One choice in a list: what is shown and the value it stands for. */
interface PromptChoice {

	name: string;

	value: string;

}

/**
 * The questions init asks. The only module that loads the prompt library, which is an ES module only, so the tool's
 * CommonJS unit tests replace it.
 */
interface Prompter {

	/** Asks for a text; validate returns an error message, or null when the answer is fine. */
	text(message: string, defaultValue: string, validate: (value: string) => string): Promise<string>;

	choose(message: string, choices: PromptChoice[], defaultValue: string): Promise<string>;

	chooseMany(message: string, choices: PromptChoice[], picked: string[]): Promise<string[]>;

	yesNo(message: string, defaultValue: boolean): Promise<boolean>;

}

class InquirerPrompter implements Prompter {

	public async text(message: string, defaultValue: string, validate: (value: string) => string): Promise<string> {
		const answer: string = await input({
			message: message,
			default: defaultValue === null ? undefined : defaultValue,
			validate: (value: string) => {
				const error: string = validate(value);

				return error === null ? true : error;
			}
		});

		return answer;
	}

	public async choose(message: string, choices: PromptChoice[], defaultValue: string): Promise<string> {
		const answer: string = await select({ message: message, choices: choices, default: defaultValue });

		return answer;
	}

	public async chooseMany(message: string, choices: PromptChoice[], picked: string[]): Promise<string[]> {
		const answer: string[] = await checkbox({
			message: message,
			choices: choices.map((choice) => ({ name: choice.name, value: choice.value, checked: picked.indexOf(choice.value) !== -1 }))
		});

		return answer;
	}

	public async yesNo(message: string, defaultValue: boolean): Promise<boolean> {
		const answer: boolean = await confirm({ message: message, default: defaultValue });

		return answer;
	}

}

function createPrompter(): Prompter {
	return new InquirerPrompter();
}

export { PromptChoice, Prompter, createPrompter };
