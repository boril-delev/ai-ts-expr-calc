import { Parser } from "#/parsing/parser.ts";
import { Scanner } from "#/scanning/scanner.ts";
import { Source } from "#/source/source.ts";
import type { Expression } from "#/syntax-tree/expression.ts";
import { Evaluator } from "./evaluator.ts";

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
        return this.#evaluator.evaluate(this.parse(new Source(line)));
    }

    /**
     * Takes a source through the stages before evaluating.
     *
     * @throws {InputError} If the source is not one valid expression.
     */
    parse(source: Source): Expression {
        return new Parser(new Scanner(source)).parse();
    }
}
