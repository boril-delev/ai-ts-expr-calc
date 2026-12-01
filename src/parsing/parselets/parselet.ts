import type { Parser } from "#/parsing/parser.ts";
import type { Token } from "#/scanning/token.ts";
import type { Expression } from "#/syntax-tree/expression.ts";

/**
 * Parses an expression that starts with a certain kind of token, such as a
 * number, `(` or the `-` of `-2`.
 */
export interface PrefixParselet {
    /**
     * Parses the rest of an expression that starts with `token`, which the
     * parser has consumed.
     *
     * @throws {InputError} If the rest of the expression is invalid.
     */
    parse(parser: Parser, token: Token): Expression;
}

/**
 * Parses the rest of an expression that continues with a certain kind of
 * token after an operand, such as the `+` of `1 + 2`.
 */
export interface InfixParselet {
    /**
     * How tightly the token binds the operand before it, as a positive
     * integer. The parser hands an operand to this parselet only if this is
     * higher than the precedence that it is parsing at.
     */
    readonly precedence: number;

    /**
     * Parses the rest of an expression that continues with `token`, which the
     * parser has consumed, after the operand `left`.
     *
     * @throws {InputError} If the rest of the expression is invalid.
     */
    parse(parser: Parser, left: Expression, token: Token): Expression;
}
