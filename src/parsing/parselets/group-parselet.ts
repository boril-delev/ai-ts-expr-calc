import { InputError } from "#/errors/input-error.ts";
import { Note } from "#/errors/note.ts";
import type { Parser } from "#/parsing/parser.ts";
import type { Token } from "#/scanning/token.ts";
import type { Expression } from "#/syntax-tree/expression.ts";
import type { PrefixParselet } from "./parselet.ts";

/**
 * Parses an expression in parentheses, such as `(1 + 2)`. The parentheses
 * leave no node in the syntax tree: they only make the expression inside them
 * one operand.
 */
export class GroupParselet implements PrefixParselet {
    /**
     * @throws {InputError} If the expression in the parentheses is invalid, or
     *     isn't followed by `)`. If the input ends instead, the parenthesis is
     *     unclosed: the error is at the end of the input, with a note at
     *     `open`.
     */
    parse(parser: Parser, open: Token): Expression {
        const expression = parser.parseExpression();
        const next = parser.tokens.peek();
        if (next.kind === "end") {
            throw new InputError("unclosed parenthesis", next.position, [
                new Note("parenthesis opened here", open.position),
            ]);
        }
        parser.expectAfterExpression("close-paren");
        return expression;
    }
}
