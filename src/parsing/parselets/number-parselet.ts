import type { Parser } from "#/parsing/parser.ts";
import type { Token } from "#/scanning/token.ts";
import type { NumberExpression } from "#/syntax-tree/expression.ts";
import type { PrefixParselet } from "./parselet.ts";

export class NumberParselet implements PrefixParselet {
    parse(parser: Parser, token: Token): NumberExpression {
        if (token.kind !== "number") {
            throw new Error(`cannot parse a "${token.kind}" token as a number`);
        }
        return { kind: "number", value: token.value };
    }
}
