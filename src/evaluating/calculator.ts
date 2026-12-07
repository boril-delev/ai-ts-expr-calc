import { Parser } from "#/parsing/parser.ts";
import { Scanner } from "#/scanning/scanner.ts";
import { Source } from "#/source/source.ts";
import type { Expression, Variable } from "#/syntax-tree/expression.ts";
import { Evaluator } from "./evaluator.ts";

export class Calculator {
    readonly #evaluator = new Evaluator();

    readonly #variables = new Map<Variable, number>();

    calculate(line: string): number {
        const value = this.#evaluator.evaluate(
            this.parse(new Source(line)),
            this.#variables,
        );
        this.#variables.set("result", value);
        return value;
    }

    parse(source: Source): Expression {
        return new Parser(new Scanner(source)).parse();
    }
}
