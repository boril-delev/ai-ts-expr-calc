import { Parser } from "#/parsing/parser.ts";
import { Scanner } from "#/scanning/scanner.ts";
import { Source } from "#/source/source.ts";
import type { Expression, Variable } from "#/syntax-tree/expression.ts";
import { Evaluator } from "./evaluator.ts";

/**
 * Takes a line of input through every stage: scanning, parsing and
 * evaluating. The scanner and the parser hold their place in a line, so it
 * makes them for each line, but one calculator can calculate any number of
 * lines. It keeps the values of the variables between them.
 */
export class Calculator {
    readonly #evaluator = new Evaluator();

    readonly #variables = new Map<Variable, number>();

    /**
     * Calculates a line, and makes its result the value of `result`, for the
     * lines after it. A line with an error leaves `result` as it was.
     *
     * @throws {InputError} If the line is not one valid expression, or uses a
     *     variable that has no value.
     */
    calculate(line: string): number {
        const value = this.#evaluator.evaluate(
            this.parse(new Source(line)),
            this.#variables,
        );
        this.#variables.set("result", value);
        return value;
    }

    /**
     * Takes a source through the stages before evaluating, so it uses and
     * changes no variable.
     *
     * @throws {InputError} If the source is not one valid expression.
     */
    parse(source: Source): Expression {
        return new Parser(new Scanner(source)).parse();
    }
}
