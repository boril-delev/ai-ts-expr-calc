import type { Parser } from "#/parsing/parser.ts";
import type { Expression } from "#/syntax-tree/expression.ts";
import type { PrefixParselet } from "./parselet.ts";

/**
 * Parses an expression in parentheses, such as `(1 + 2)`. The parentheses
 * leave no node in the syntax tree: they only make the expression inside them
 * one operand.
 */
export class GroupParselet implements PrefixParselet {
    parse(parser: Parser): Expression {
        const expression = parser.parseExpression();
        // TODO: If the closing parenthesis is missing, also report the
        // position of the opening parenthesis that it would close.
        parser.tokens.expect("close-paren");
        return expression;
    }
}
