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

export const KEYWORDS = { result: "result" } as const;

export type KeywordKind = (typeof KEYWORDS)[keyof typeof KEYWORDS];

export function symbolOf(
    kind: SymbolKind,
    symbols: Readonly<Record<string, SymbolKind>> = SYMBOLS,
): string {
    return firstTextOf(kind, symbols, "symbol");
}

export function keywordOf(
    kind: KeywordKind,
    keywords: Readonly<Record<string, KeywordKind>> = KEYWORDS,
): string {
    return firstTextOf(kind, keywords, "keyword");
}

export function keywordsOf(
    kind: KeywordKind,
    keywords: Readonly<Record<string, KeywordKind>> = KEYWORDS,
): string[] {
    return textsOf(kind, keywords);
}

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

export function isIdentifierStart(codePoint: string): boolean {
    return IDENTIFIER_START.test(codePoint);
}

export function isIdentifierPart(codePoint: string): boolean {
    return isIdentifierStart(codePoint) || DIGIT_CODE_POINTS.has(codePoint);
}

// TODO: Also accept the rest of Unicode's whitespace (the White_Space
// property), such as the no-break space and the ideographic space.
const WHITESPACE = " \t";

const WHITESPACE_CODE_POINTS: ReadonlySet<string> = new Set(WHITESPACE);

export function isWhitespace(codePoint: string): boolean {
    return WHITESPACE_CODE_POINTS.has(codePoint);
}
