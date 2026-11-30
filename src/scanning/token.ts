import type { SymbolKind } from "#/config/syntax.ts";
import type { Position } from "#/source/position.ts";

/** A token: a number, a symbol, or the end of the input. */
export type Token = NumberToken | SymbolToken | EndToken;

/** The kind of a token: `"number"`, a symbol's kind or `"end"`. */
export type TokenKind = Token["kind"];

/** A number, such as `3.14`. */
export interface NumberToken {
    readonly kind: "number";
    /** The number as typed, such as `00.50`. */
    readonly text: string;
    /** The number's value, such as `0.5`. */
    readonly value: number;
    /** The position of the number's first digit. */
    readonly position: Position;
}

/** A symbol: an operator or a parenthesis. */
export interface SymbolToken {
    /** The kind of token that the symbol makes, such as `"power"`. */
    readonly kind: SymbolKind;
    /** The symbol as typed, such as `**`. */
    readonly text: string;
    /** The position of the symbol's first code point. */
    readonly position: Position;
}

/** The end of the input. */
export interface EndToken {
    readonly kind: "end";
    readonly text: "";
    /** The end position, just past the last code point. */
    readonly position: Position;
}
