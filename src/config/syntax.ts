/**
 * The calculator's syntax: every character and text that the scanners look
 * for. The scanners read them from here, so the syntax can change here without
 * changing the scanners.
 */

/**
 * The symbols (operators and parentheses), each mapped to the kind of token it
 * makes. Several symbols can make the same kind. A symbol can be more than one
 * code point long, and the longest symbol that matches wins: `2 ** 3` has
 * `**`, not two `*`. A kind must not be `"number"`, `"end"` or a keyword's
 * kind, which are the kinds of the other tokens. A symbol must not start with
 * a code point that starts an identifier (see `isIdentifierStart`).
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
 * The keywords, which are the identifiers that mean something, each mapped to
 * the kind of token it makes, as symbols are. Several keywords can make the
 * same kind. A kind must not be `"number"`, `"end"` or a symbol's kind, which
 * are the kinds of the other tokens.
 */
export const KEYWORDS = { result: "result" } as const;

export type KeywordKind = (typeof KEYWORDS)[keyof typeof KEYWORDS];

/**
 * Returns the text of the first symbol that makes `kind`.
 *
 * @throws {Error} If no symbol makes `kind`.
 */
export function symbolOf(
    kind: SymbolKind,
    symbols: Readonly<Record<string, SymbolKind>> = SYMBOLS,
): string {
    return firstTextOf(kind, symbols, "symbol");
}

/**
 * Returns the text of the first keyword that makes `kind`.
 *
 * @throws {Error} If no keyword makes `kind`.
 */
export function keywordOf(
    kind: KeywordKind,
    keywords: Readonly<Record<string, KeywordKind>> = KEYWORDS,
): string {
    return firstTextOf(kind, keywords, "keyword");
}

/** Returns the text of every keyword that makes `kind`, in order. */
export function keywordsOf(
    kind: KeywordKind,
    keywords: Readonly<Record<string, KeywordKind>> = KEYWORDS,
): string[] {
    return textsOf(kind, keywords);
}

/**
 * @param what What the texts are, for the error.
 * @throws {Error} If no text in `texts` makes `kind`.
 */
function firstTextOf<Kind extends string>(
    kind: Kind,
    texts: Readonly<Record<string, Kind>>,
    what: "symbol" | "keyword",
): string {
    const [text] = textsOf(kind, texts);
    if (text === undefined) {
        throw new Error(`no ${what} makes "${kind}" tokens`);
    }
    return text;
}

/** Returns every text in `texts` that makes `kind`, in order. */
function textsOf<Kind extends string>(
    kind: Kind,
    texts: Readonly<Record<string, Kind>>,
): string[] {
    return Object.entries(texts)
        .filter(([, textKind]) => textKind === kind)
        .map(([text]) => text);
}

export const DIGITS = "0123456789";

export const DECIMAL_POINT = ".";

// TODO: Follow Unicode's rules for identifiers (UAX #31), which also accept
// combining marks, such as the accent of an "é" written as "e" and an accent,
// and the digits of other scripts.
const IDENTIFIER_START = /^[\p{L}_]$/u;

const DIGIT_CODE_POINTS: ReadonlySet<string> = new Set(DIGITS);

/**
 * An identifier is a letter or an underscore, followed by any number of
 * letters, digits and underscores, such as `result`, `x1` or `_a_b`. A digit
 * can't start one, since it starts a number. Error messages treat all three as
 * visible (see `describeCodePoint`), so one can show an identifier as it was
 * typed.
 */
export function isIdentifierStart(codePoint: string): boolean {
    return IDENTIFIER_START.test(codePoint);
}

/** Whether `codePoint` can follow the first code point of an identifier. */
export function isIdentifierPart(codePoint: string): boolean {
    return isIdentifierStart(codePoint) || DIGIT_CODE_POINTS.has(codePoint);
}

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
