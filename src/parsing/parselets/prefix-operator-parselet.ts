import type { Parser } from "#/parsing/parser.ts";
import type {
    UnaryExpression,
    UnaryOperator,
} from "#/syntax-tree/expression.ts";
import type { PrefixParselet } from "./parselet.ts";

/** Parses an expression that starts with a prefix operator, such as `-2`. */
export class PrefixOperatorParselet implements PrefixParselet {
    readonly #operator: UnaryOperator;

    readonly #precedence: number;

    /**
     * @param operator What the operator does.
     * @param precedence How tightly the operator binds its operand: the
     *     operand takes in the infix operators with a higher precedence.
     */
    constructor(operator: UnaryOperator, precedence: number) {
        this.#operator = operator;
        this.#precedence = precedence;
    }

    parse(parser: Parser): UnaryExpression {
        const operand = parser.parseExpression(this.#precedence);
        return { kind: "unary", operator: this.#operator, operand };
    }
}
