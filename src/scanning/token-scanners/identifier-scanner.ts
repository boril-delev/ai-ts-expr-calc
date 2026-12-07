import {
    isIdentifierPart,
    isIdentifierStart,
    type KeywordKind,
    KEYWORDS,
} from "#/config/syntax.ts";
import { InputError } from "#/errors/input-error.ts";
import type { Cursor } from "#/scanning/cursor.ts";
import type { KeywordToken } from "#/scanning/token.ts";
import type { TokenScanner } from "./token-scanner.ts";

/**
 * Scans an identifier, which must be a keyword, such as `result`. It scans the
 * whole identifier, so `results` and `result2` are unknown identifiers rather
 * than `result` followed by `s` or `2`.
 */
// TODO: Accept identifiers that aren't keywords, such as the names of
// variables that the user defines, if the syntax ever has them.
export class IdentifierScanner implements TokenScanner {
    // A map, unlike an object, has no inherited keys, such as "constructor".
    readonly #kinds: ReadonlyMap<string, KeywordKind>;

    constructor(keywords: Readonly<Record<string, KeywordKind>> = KEYWORDS) {
        this.#kinds = new Map(Object.entries(keywords));
    }

    /** @throws {InputError} If the identifier is not a keyword. */
    scan(cursor: Cursor): KeywordToken | undefined {
        if (!cursor.nextIs(isIdentifierStart)) {
            return undefined;
        }
        const start = cursor.index;
        const position = cursor.position;
        cursor.advance();
        cursor.skipWhile(isIdentifierPart);
        const text = cursor.textFrom(start);
        const kind = this.#kinds.get(text);
        if (kind === undefined) {
            throw new InputError(`unknown identifier "${text}"`, position);
        }
        return { kind, text, position };
    }
}
