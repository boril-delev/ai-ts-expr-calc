import { type Command, INITIAL_MESSAGE, PROMPT } from "#/config/repl.ts";
import { InputError } from "#/errors/input-error.ts";
import { Calculator } from "#/evaluating/calculator.ts";
import { Source } from "#/source/source.ts";
import { formatError } from "./format-error.ts";
import { formatHelp } from "./format-help.ts";
import { formatResult } from "./format-result.ts";
import { formatTree } from "./format-tree.ts";
import { parseCommand } from "./parse-command.ts";
import { type LineOutcome, promptForLines } from "./prompt-for-lines.ts";

type Action = (argument: Source) => LineOutcome;

export class Repl {
    readonly #input: NodeJS.ReadableStream;

    readonly #output: NodeJS.WritableStream;

    readonly #calculator: Calculator;

    readonly #actions: Readonly<Record<Command, Action>> = {
        help: () => this.#print(formatHelp()),
        quit: () => "stop",
        tree: (argument) =>
            this.#print(formatTree(this.#calculator.parse(argument))),
    };

    constructor(
        input: NodeJS.ReadableStream,
        output: NodeJS.WritableStream,
        calculator = new Calculator(),
    ) {
        this.#input = input;
        this.#output = output;
        this.#calculator = calculator;
    }

    run(): Promise<void> {
        this.#print(INITIAL_MESSAGE);
        return promptForLines(this.#input, this.#output, PROMPT, (line) =>
            this.#handleLine(line),
        );
    }

    #handleLine(line: string): LineOutcome {
        try {
            const call = parseCommand(new Source(line));
            return call === undefined
                ? this.#calculate(line)
                : this.#actions[call.command](call.argument);
        } catch (error) {
            if (error instanceof InputError) {
                return this.#print(formatError(error));
            }
            throw error;
        }
    }

    #calculate(line: string): LineOutcome {
        return this.#print(formatResult(this.#calculator.calculate(line)));
    }

    #print(text: string): LineOutcome {
        this.#output.write(`${text}\n`);
        return "continue";
    }
}
