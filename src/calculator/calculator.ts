import { Evaluator } from "#/evaluating/evaluator.ts";
import { Parser } from "#/parsing/parser.ts";
import { Scanner } from "#/scanning/scanner.ts";
import { Source } from "#/source/source.ts";

/**
 * Takes a line of input through every stage: scanning, parsing and
 * evaluating. The scanner and the parser hold their place in a line, so it
 * makes them for each line, but one calculator can calculate any number of
 * lines.
 */
export class Calculator {
    readonly #evaluator = new Evaluator();

    /** @throws {InputError} If the line is not one valid expression. */
    calculate(line: string): number {
        const parser = new Parser(new Scanner(new Source(line)));
        return this.#evaluator.evaluate(parser.parse());
    }
}
