import type { Parser } from "#/parsing/parser.ts";
import type { Token } from "#/scanning/token.ts";
import type { Expression } from "#/syntax-tree/expression.ts";

export interface PrefixParselet {
    parse(parser: Parser, token: Token): Expression;
}

export interface InfixParselet {
    readonly precedence: number;

    parse(parser: Parser, left: Expression, token: Token): Expression;
}
