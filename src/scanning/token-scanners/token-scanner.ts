import type { Cursor } from "#/scanning/cursor.ts";
import type { Token } from "#/scanning/token.ts";

export interface TokenScanner {
    scan(cursor: Cursor): Token | undefined;
}
