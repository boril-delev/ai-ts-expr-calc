import { InputError } from "#/errors/input-error.ts";
import { Note } from "#/errors/note.ts";
import type { Parser } from "#/parsing/parser.ts";
import type { Token } from "#/scanning/token.ts";
import type { Expression } from "#/syntax-tree/expression.ts";
import type { PrefixParselet } from "./parselet.ts";

export class GroupParselet implements PrefixParselet {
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
