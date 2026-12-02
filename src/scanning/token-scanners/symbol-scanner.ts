import { type SymbolKind, SYMBOLS } from "#/config/syntax.ts";
import type { Cursor } from "#/scanning/cursor.ts";
import type { SymbolToken } from "#/scanning/token.ts";
import type { TokenScanner } from "./token-scanner.ts";

/**
 * The longest symbol that matches wins, so `**` is one symbol rather than
 * two `*`.
 */
export class SymbolScanner implements TokenScanner {
    readonly #kinds: ReadonlyMap<string, SymbolKind>;

    readonly #maxLength: number;

    constructor(symbols: Readonly<Record<string, SymbolKind>> = SYMBOLS) {
        this.#kinds = new Map(Object.entries(symbols));
        this.#maxLength = Math.max(
            0,
            ...Array.from(
                this.#kinds.keys(),
                (text) => Array.from(text).length,
            ),
        );
    }

    scan(cursor: Cursor): SymbolToken | undefined {
        // Try the longest symbols first.
        for (let length = this.#maxLength; length > 0; length--) {
            const text = cursor.lookahead(length);
            if (text === undefined) {
                continue;
            }
            const kind = this.#kinds.get(text);
            if (kind !== undefined) {
                const position = cursor.position;
                cursor.advance(length);
                return { kind, text, position };
            }
        }
        return undefined;
    }
}
