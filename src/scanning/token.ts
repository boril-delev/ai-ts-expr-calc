import type { KeywordKind, SymbolKind } from "#/config/syntax.ts";
import type { Position } from "#/source/position.ts";

export type Token = NumberToken | SymbolToken | KeywordToken | EndToken;

export type TokenKind = Token["kind"];

export interface NumberToken {
    readonly kind: "number";
    readonly text: string;
    readonly value: number;
    readonly position: Position;
}

export interface SymbolToken {
    readonly kind: SymbolKind;
    readonly text: string;
    readonly position: Position;
}

export interface KeywordToken {
    readonly kind: KeywordKind;
    readonly text: string;
    readonly position: Position;
}

export interface EndToken {
    readonly kind: "end";
    readonly text: "";
    readonly position: Position;
}
