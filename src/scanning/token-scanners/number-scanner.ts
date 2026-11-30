import { DECIMAL_POINT, DIGITS } from "#/config/syntax.ts";
import { describeCodePoint } from "#/errors/describe-code-point.ts";
import { InputError } from "#/errors/input-error.ts";
import type { Cursor } from "#/scanning/cursor.ts";
import type { NumberToken } from "#/scanning/token.ts";
import type { TokenScanner } from "./token-scanner.ts";

/**
 * Scans a number: one or more digits, optionally followed by a decimal point
 * and one or more digits, such as `3.14`.
 */
export class NumberScanner implements TokenScanner {
    /** The ASCII digit with the same value as each digit. */
    readonly #asciiDigits: ReadonlyMap<string, string>;

    readonly #decimalPoint: string;

    /** Whether `codePoint` is a digit. */
    readonly #isDigit = (codePoint: string): boolean =>
        this.#asciiDigits.has(codePoint);

    /**
     * @param digits The ten digits, from 0 to 9, each one code point.
     * @param decimalPoint The code point between the whole part and the
     *     fraction.
     */
    constructor(digits = DIGITS, decimalPoint = DECIMAL_POINT) {
        this.#asciiDigits = new Map(
            Array.from(digits, (digit, value): [string, string] => [
                digit,
                String(value),
            ]),
        );
        this.#decimalPoint = decimalPoint;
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
        const text = cursor.textFrom(start);
        const value = this.#toNumber(text);
        if (value === Infinity) {
            throw new InputError("number is too large", position);
        }
        return { kind: "number", text, value, position };
    }

    /**
     * Returns the value of a number's text, rounded to the nearest 64-bit
     * float. It rewrites the text with ASCII digits and ".", which `Number`
     * reads as a decimal number (even with leading zeros).
     */
    #toNumber(text: string): number {
        const ascii = Array.from(text, (codePoint) =>
            codePoint === this.#decimalPoint
                ? "."
                : this.#asciiDigits.get(codePoint),
        );
        return Number(ascii.join(""));
    }
}
