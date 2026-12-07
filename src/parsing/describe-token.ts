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

export function describeToken(token: Token): string {
    return token.kind === "end" ? END_OF_INPUT : `"${token.text}"`;
}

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
