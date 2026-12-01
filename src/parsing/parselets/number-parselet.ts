import type { Parser } from "#/parsing/parser.ts";
import type { Token } from "#/scanning/token.ts";
import type { NumberExpression } from "#/syntax-tree/expression.ts";
import type { PrefixParselet } from "./parselet.ts";

/** Parses a number, such as `3.14`. */
export class NumberParselet implements PrefixParselet {
    /**
     * @throws {Error} If `token` is not a number, which means that the grammar
     *     gave this parselet the wrong kind of token.
     */
    parse(parser: Parser, token: Token): NumberExpression {
        if (token.kind !== "number") {
            throw new Error(`cannot parse a "${token.kind}" token as a number`);
        }
        return { kind: "number", value: token.value };
    }
}
