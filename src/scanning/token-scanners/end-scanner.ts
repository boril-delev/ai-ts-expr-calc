import type { Cursor } from "#/scanning/cursor.ts";
import type { EndToken } from "#/scanning/token.ts";
import type { TokenScanner } from "./token-scanner.ts";

export class EndScanner implements TokenScanner {
    scan(cursor: Cursor): EndToken | undefined {
        if (!cursor.isAtEnd) {
            return undefined;
        }
        return { kind: "end", text: "", position: cursor.position };
    }
}
