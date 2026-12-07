import type { Associativity } from "#/config/operators.ts";
import type { Parser } from "#/parsing/parser.ts";
import type {
    BinaryExpression,
    BinaryOperator,
    Expression,
} from "#/syntax-tree/expression.ts";
import type { InfixParselet } from "./parselet.ts";

export class InfixOperatorParselet implements InfixParselet {
    readonly precedence: number;

    readonly #operator: BinaryOperator;

    readonly #rightPrecedence: number;

    constructor(
        operator: BinaryOperator,
        precedence: number,
        associativity: Associativity,
    ) {
        this.#operator = operator;
        this.precedence = precedence;
        this.#rightPrecedence =
            associativity === "left" ? precedence : precedence - 1;
    }

    parse(parser: Parser, left: Expression): BinaryExpression {
        const right = parser.parseExpression(this.#rightPrecedence);
        return { kind: "binary", operator: this.#operator, left, right };
    }
}
