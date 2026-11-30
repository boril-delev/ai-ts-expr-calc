import { SYMBOLS, type SymbolKind } from "#/config/syntax.ts";
import type { Cursor } from "#/scanning/cursor.ts";
import type { SymbolToken } from "#/scanning/token.ts";
import type { TokenScanner } from "./token-scanner.ts";

/**
 * Scans a symbol: an operator or a parenthesis. The longest symbol that
 * matches wins, so `**` is one symbol rather than two `*`.
 */
export class SymbolScanner implements TokenScanner {
    /** The kind of token that each symbol makes, by the symbol's text. */
    readonly #kinds: ReadonlyMap<string, SymbolKind>;

    /** The length of the longest symbol, in code points. */
    readonly #maxLength: number;

    /** @param symbols The kind of token that each symbol makes, by its text. */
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
