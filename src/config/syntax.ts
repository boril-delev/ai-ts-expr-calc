/**
 * The calculator's syntax: every character and text that the scanners look
 * for. The scanners read them from here, so the syntax can change here without
 * changing the scanners.
 */

/**
 * The symbols (operators and parentheses), each mapped to the kind of token it
 * makes. Several symbols can make the same kind. A symbol can be more than one
 * code point long, and the longest symbol that matches wins: `2 ** 3` has
 * `**`, not two `*`. A kind must not be `"number"` or `"end"`, which are the
 * kinds of the other tokens.
 */
export const SYMBOLS = {
    "+": "plus",
    "-": "minus",
    "*": "multiply",
    "/": "divide",
    "**": "power",
    "(": "open-paren",
    ")": "close-paren",
} as const;

export type SymbolKind = (typeof SYMBOLS)[keyof typeof SYMBOLS];

/**
 * Returns the text of the first symbol that makes `kind`.
 *
 * @throws {Error} If no symbol makes `kind`.
 */
export function symbolOf(
    kind: SymbolKind,
    symbols: Readonly<Record<string, SymbolKind>> = SYMBOLS,
): string {
    for (const [text, symbolKind] of Object.entries(symbols)) {
        if (symbolKind === kind) {
            return text;
        }
    }
    throw new Error(`no symbol makes "${kind}" tokens`);
}

export const DIGITS = "0123456789";

export const DECIMAL_POINT = ".";

// TODO: Also accept the rest of Unicode's whitespace (the White_Space
// property), such as the no-break space and the ideographic space.
const WHITESPACE = " \t";

const WHITESPACE_CODE_POINTS: ReadonlySet<string> = new Set(WHITESPACE);

/**
 * The scanner skips whitespace between tokens, and the REPL ignores it around a
 * command. Both check for it with this function, so that they agree on what
 * whitespace is.
 */
export function isWhitespace(codePoint: string): boolean {
    return WHITESPACE_CODE_POINTS.has(codePoint);
}
