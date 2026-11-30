import type { Cursor } from "#/scanning/cursor.ts";
import type { EndToken } from "#/scanning/token.ts";
import type { TokenScanner } from "./token-scanner.ts";

/**
 * Scans the end of the input. The end token consumes nothing, so this scans
 * it again every time it is asked at the end.
 */
export class EndScanner implements TokenScanner {
    scan(cursor: Cursor): EndToken | undefined {
        if (!cursor.isAtEnd) {
            return undefined;
        }
        return { kind: "end", text: "", position: cursor.position };
    }
}
