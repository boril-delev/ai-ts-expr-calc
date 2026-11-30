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

/** The kind of token that a symbol makes, such as `"power"` for `**`. */
export type SymbolKind = (typeof SYMBOLS)[keyof typeof SYMBOLS];

/** The ten digits, from 0 to 9, each one code point. */
export const DIGITS = "0123456789";

/** The code point between the whole part and the fraction of a number. */
export const DECIMAL_POINT = ".";

/** The code points skipped between tokens: a space and a tab. */
// TODO: Also accept the rest of Unicode's whitespace (the White_Space
// property), such as the no-break space and the ideographic space.
export const WHITESPACE = " \t";
