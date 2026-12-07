import { isWhitespace } from "#/config/syntax.ts";
import { describeCodePoint } from "#/errors/describe-code-point.ts";
import { InputError } from "#/errors/input-error.ts";
import type { Source } from "#/source/source.ts";
import { Cursor } from "./cursor.ts";
import type { Token } from "./token.ts";
import { EndScanner } from "./token-scanners/end-scanner.ts";
import { IdentifierScanner } from "./token-scanners/identifier-scanner.ts";
import { NumberScanner } from "./token-scanners/number-scanner.ts";
import { SymbolScanner } from "./token-scanners/symbol-scanner.ts";
import type { TokenScanner } from "./token-scanners/token-scanner.ts";

const TOKEN_SCANNERS: readonly TokenScanner[] = [
    new NumberScanner(),
    new IdentifierScanner(),
    new SymbolScanner(),
    new EndScanner(),
];

export class Scanner {
    readonly #cursor: Cursor;

    readonly #tokenScanners: readonly TokenScanner[];

    constructor(
        source: Source,
        tokenScanners: readonly TokenScanner[] = TOKEN_SCANNERS,
    ) {
        this.#cursor = new Cursor(source);
        this.#tokenScanners = tokenScanners;
    }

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
