import { DECIMAL_POINT, DIGITS, isIdentifierPart } from "#/config/syntax.ts";
import { describeCodePoint } from "#/errors/describe-code-point.ts";
import { InputError } from "#/errors/input-error.ts";
import type { Cursor } from "#/scanning/cursor.ts";
import type { NumberToken } from "#/scanning/token.ts";
import type { TokenScanner } from "./token-scanner.ts";

export class NumberScanner implements TokenScanner {
    readonly #asciiDigits: ReadonlyMap<string, string>;

    readonly #decimalPoint: string;

    readonly #isPartOfIdentifier: (codePoint: string) => boolean;

    readonly #isDigit = (codePoint: string): boolean =>
        this.#asciiDigits.has(codePoint);

    constructor(
        digits = DIGITS,
        decimalPoint = DECIMAL_POINT,
        isPartOfIdentifier = isIdentifierPart,
    ) {
        this.#asciiDigits = new Map(
            Array.from(digits, (digit, value): [string, string] => [
                digit,
                String(value),
            ]),
        );
        this.#decimalPoint = decimalPoint;
        this.#isPartOfIdentifier = isPartOfIdentifier;
    }

    scan(cursor: Cursor): NumberToken | undefined {
        if (!cursor.nextIs(this.#isDigit)) {
            return undefined;
        }
        const start = cursor.index;
        const position = cursor.position;
        cursor.skipWhile(this.#isDigit);
        if (cursor.peek() === this.#decimalPoint) {
            const decimalPointPosition = cursor.position;
            cursor.advance();
            if (!cursor.nextIs(this.#isDigit)) {
                throw new InputError(
                    `expected a digit after ${describeCodePoint(this.#decimalPoint)}`,
                    decimalPointPosition,
                );
            }
            cursor.skipWhile(this.#isDigit);
        }
        if (cursor.nextIs(this.#isPartOfIdentifier)) {
            const trailingPosition = cursor.position;
            cursor.skipWhile(this.#isPartOfIdentifier);
            throw new InputError(
                "unexpected trailing characters after number",
                trailingPosition,
            );
        }
        const text = cursor.textFrom(start);
        const value = this.#toNumber(text);
        if (value === Infinity) {
            throw new InputError("number is too large", position);
        }
        return { kind: "number", text, value, position };
    }

    #toNumber(text: string): number {
        const ascii = Array.from(text, (codePoint) =>
            codePoint === this.#decimalPoint
                ? "."
                : this.#asciiDigits.get(codePoint),
        );
        return Number(ascii.join(""));
    }
}
