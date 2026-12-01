import type { Parser } from "#/parsing/parser.ts";
import type {
    UnaryExpression,
    UnaryOperator,
} from "#/syntax-tree/expression.ts";
import type { PrefixParselet } from "./parselet.ts";

export class PrefixOperatorParselet implements PrefixParselet {
    readonly #operator: UnaryOperator;

    readonly #precedence: number;

    constructor(operator: UnaryOperator, precedence: number) {
        this.#operator = operator;
        this.#precedence = precedence;
    }

    parse(parser: Parser): UnaryExpression {
        const operand = parser.parseExpression(this.#precedence);
        return { kind: "unary", operator: this.#operator, operand };
    }
}
