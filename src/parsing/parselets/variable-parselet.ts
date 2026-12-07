import type { Parser } from "#/parsing/parser.ts";
import type { Token } from "#/scanning/token.ts";
import type { Variable, VariableExpression } from "#/syntax-tree/expression.ts";
import type { PrefixParselet } from "./parselet.ts";

/** Parses a keyword that refers to a variable, such as `result`. */
export class VariableParselet implements PrefixParselet {
    readonly #variable: Variable;

    constructor(variable: Variable) {
        this.#variable = variable;
    }

    parse(parser: Parser, keyword: Token): VariableExpression {
        return {
            kind: "variable",
            variable: this.#variable,
            position: keyword.position,
        };
    }
}
