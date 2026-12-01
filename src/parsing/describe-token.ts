import { SYMBOLS, type SymbolKind } from "#/config/syntax.ts";
import type { Token, TokenKind } from "#/scanning/token.ts";

/** How an error message shows the end of the input. */
const END_OF_INPUT = "the end of the input";

/**
 * Describes a token for an error message: its text in quotes, such as `"*"` or
 * `"3.14"`, or "the end of the input" for the end token.
 */
export function describeToken(token: Token): string {
    return token.kind === "end" ? END_OF_INPUT : `"${token.text}"`;
}

/**
 * Describes a kind of token for an error message: the text of the symbol that
 * makes it, in quotes, such as `")"` for `"close-paren"`, or "a number" or
 * "the end of the input".
 *
 * @param symbols The kind of token that each symbol makes, by its text.
 * @throws {Error} If `kind` is a symbol's kind, but no symbol makes it.
 */
export function describeTokenKind(
    kind: TokenKind,
    symbols: Readonly<Record<string, SymbolKind>> = SYMBOLS,
): string {
    switch (kind) {
    case "number":
        return "a number";
    case "end":
        return END_OF_INPUT;
    default:
        return describeSymbolKind(kind, symbols);
    }
}

/** Returns the text of the first symbol that makes `kind`, in quotes. */
// TODO: Show every symbol that makes `kind`, such as `"*" or "×"`, if a kind
// ever has more than one.
function describeSymbolKind(
    kind: SymbolKind,
    symbols: Readonly<Record<string, SymbolKind>>,
): string {
    for (const [text, symbolKind] of Object.entries(symbols)) {
        if (symbolKind === kind) {
            return `"${text}"`;
        }
    }
    throw new Error(`no symbol makes "${kind}" tokens`);
}
