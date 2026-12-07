import {
    type KeywordKind,
    keywordOf,
    KEYWORDS,
    type SymbolKind,
    symbolOf,
    SYMBOLS,
} from "#/config/syntax.ts";
import type { Token, TokenKind } from "#/scanning/token.ts";

const END_OF_INPUT = "the end of the input";

const KEYWORD_KINDS: ReadonlySet<TokenKind> = new Set<TokenKind>(
    Object.values(KEYWORDS),
);

/**
 * Describes a token for an error message: its text in quotes, such as `"*"` or
 * `"3.14"`, or "the end of the input" for the end token.
 */
export function describeToken(token: Token): string {
    return token.kind === "end" ? END_OF_INPUT : `"${token.text}"`;
}

/**
 * Describes a kind of token for an error message: the text of the symbol or
 * keyword that makes it, in quotes, such as `")"` for `"close-paren"`, or
 * "a number" or "the end of the input".
 *
 * @throws {Error} If `kind` is a symbol's or a keyword's kind, but no symbol or
 *     keyword makes it.
 */
export function describeTokenKind(
    kind: TokenKind,
    symbols: Readonly<Record<string, SymbolKind>> = SYMBOLS,
    keywords: Readonly<Record<string, KeywordKind>> = KEYWORDS,
): string {
    switch (kind) {
    case "number":
        return "a number";
    case "end":
        return END_OF_INPUT;
    default: {
        // TODO: Show every symbol or keyword that makes `kind`, such as
        // `"*" or "×"`, if a kind ever has more than one.
        const text = isKeywordKind(kind)
            ? keywordOf(kind, keywords)
            : symbolOf(kind, symbols);
        return `"${text}"`;
    }
    }
}

function isKeywordKind(kind: TokenKind): kind is KeywordKind {
    return KEYWORD_KINDS.has(kind);
}
