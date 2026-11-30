import { WHITESPACE } from "#/config/syntax.ts";
import { describeCodePoint } from "#/errors/describe-code-point.ts";
import { InputError } from "#/errors/input-error.ts";
import type { Source } from "#/source/source.ts";
import { Cursor } from "./cursor.ts";
import type { Token } from "./token.ts";
import { EndScanner } from "./token-scanners/end-scanner.ts";
import { NumberScanner } from "./token-scanners/number-scanner.ts";
import { SymbolScanner } from "./token-scanners/symbol-scanner.ts";
import type { TokenScanner } from "./token-scanners/token-scanner.ts";

/** The token scanners that a scanner uses by default, in the order it tries them. */
const TOKEN_SCANNERS: readonly TokenScanner[] = [
    new NumberScanner(),
    new SymbolScanner(),
    new EndScanner(),
];

/** The code points that a scanner skips between tokens. */
const WHITESPACE_CODE_POINTS: ReadonlySet<string> = new Set(WHITESPACE);

/**
 * Splits a source into tokens, from left to right.
 *
 * It skips whitespace, then asks its token scanners, in order, to scan the
 * next token. It scans lazily, one token per call to `nextToken`, so that the
 * parser finds errors in the order they appear in the input.
 */
export class Scanner {
    readonly #cursor: Cursor;

    readonly #tokenScanners: readonly TokenScanner[];

    /**
     * @param tokenScanners The token scanners to try, in order. The first
     *     token that one of them scans is the next token.
     */
    constructor(
        source: Source,
        tokenScanners: readonly TokenScanner[] = TOKEN_SCANNERS,
    ) {
        this.#cursor = new Cursor(source);
        this.#tokenScanners = tokenScanners;
    }

    /**
     * Skips whitespace, then scans and returns the next token. At the end of
     * the source, it returns an end token, every time it is called.
     *
     * @throws {InputError} If the next token is invalid. The scanner is not
     *     meant to be used after that.
     */
    nextToken(): Token {
        this.#cursor.skipWhile(isWhitespace);
        for (const tokenScanner of this.#tokenScanners) {
            const token = tokenScanner.scan(this.#cursor);
            if (token !== undefined) {
                return token;
            }
        }
        const codePoint = this.#cursor.peek();
        if (codePoint === undefined) {
            throw new Error("no token scanner scans the end of the input");
        }
        throw new InputError(
            `unexpected character ${describeCodePoint(codePoint)}`,
            this.#cursor.position,
        );
    }
}

/** Whether `codePoint` is whitespace, which is skipped between tokens. */
function isWhitespace(codePoint: string): boolean {
    return WHITESPACE_CODE_POINTS.has(codePoint);
}
