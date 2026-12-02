import { type Command, COMMANDS, PROMPT } from "#/config/repl.ts";
import { isWhitespace } from "#/config/syntax.ts";
import { InputError } from "#/errors/input-error.ts";
import { Calculator } from "#/evaluating/calculator.ts";
import { formatError } from "./format-error.ts";
import { formatResult } from "./format-result.ts";
import { type LineOutcome, promptForLines } from "./prompt-for-lines.ts";

const COMMANDS_BY_TEXT: ReadonlyMap<string, Command> = new Map(
    Object.entries(COMMANDS),
);

/**
 * Prompts for lines, and runs each one that is a command. It calculates the
 * others, and prints their results, or the errors in them.
 */
export class Repl {
    readonly #input: NodeJS.ReadableStream;

    readonly #output: NodeJS.WritableStream;

    readonly #calculator: Calculator;

    /** What each command does. TypeScript rejects a command without one. */
    readonly #actions: Readonly<Record<Command, () => LineOutcome>> = {
        quit: () => "stop",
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

    /**
     * Runs until the user quits, the input ends or the output is closed. An
     * error other than an InputError (a bug, or the output failing) ends the
     * REPL, and the promise rejects with it.
     */
    run(): Promise<void> {
        return promptForLines(this.#input, this.#output, PROMPT, (line) =>
            this.#handleLine(line),
        );
    }

    #handleLine(line: string): LineOutcome {
        const command = COMMANDS_BY_TEXT.get(trimWhitespace(line));
        if (command !== undefined) {
            return this.#actions[command]();
        }
        this.#output.write(`${this.#calculate(line)}\n`);
        return "continue";
    }

    /** Returns the line's result, or the error in it, as text to print. */
    #calculate(line: string): string {
        try {
            return formatResult(this.#calculator.calculate(line));
        } catch (error) {
            if (error instanceof InputError) {
                return formatError(error);
            }
            throw error;
        }
    }
}

function trimWhitespace(line: string): string {
    const codePoints = Array.from(line);
    const start = codePoints.findIndex((codePoint) => !isWhitespace(codePoint));
    if (start === -1) {
        return "";
    }
    const end = codePoints.findLastIndex(
        (codePoint) => !isWhitespace(codePoint),
    );
    return codePoints.slice(start, end + 1).join("");
}
