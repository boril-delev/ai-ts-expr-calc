import type { Cursor } from "#/scanning/cursor.ts";
import type { Token } from "#/scanning/token.ts";

/** Scans one kind of token, such as numbers. */
export interface TokenScanner {
    /**
     * Scans a token of this scanner's kind at the cursor, and moves the cursor
     * past it. Returns `undefined`, without moving the cursor, if no token of
     * this kind starts there.
     *
     * @throws {InputError} If a token of this kind starts at the cursor but is
     *     invalid, such as the number `5.`.
     */
    scan(cursor: Cursor): Token | undefined;
}
