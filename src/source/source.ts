import type { Position } from "./position.ts";

/**
 * The input line, or the rest of it from some position on, split into Unicode
 * code points.
 *
 * Its indexes count code points from 0, not the UTF-16 code units that index
 * a string: "🙂" is one code point but two code units. A lone surrogate counts
 * as one code point.
 */
export class Source {
    readonly #codePoints: readonly string[];

    readonly #start: Position;

    /**
     * @param start The position of the first code point. It is not column 1 if
     *     `text` is only the rest of the line.
     */
    constructor(text: string, start: Position = { column: 1 }) {
        // Iterating a string yields its code points, each as a string.
        this.#codePoints = Array.from(text);
        this.#start = start;
    }

    get length(): number {
        return this.#codePoints.length;
    }

    /**
     * Returns the code point at `index`, or `undefined` if there is none. A
     * negative `index` has none (unlike in `Array.prototype.at`).
     */
    at(index: number): string | undefined {
        return this.#codePoints[index];
    }

    /** @throws {RangeError} Unless `0 <= start <= end <= length`. */
    slice(start: number, end: number): string {
        this.#checkRange(start, end);
        return this.#codePoints.slice(start, end).join("");
    }

    /**
     * An `index` of `length` gives the end position, just past the last code
     * point.
     *
     * @throws {RangeError} Unless `0 <= index <= length`.
     */
    positionAt(index: number): Position {
        this.#checkRange(index, index);
        return { column: this.#start.column + index };
    }

    /**
     * Throws a RangeError unless `start` and `end` are integers with
     * `0 <= start <= end <= length`. It means a bug, not invalid input.
     */
    #checkRange(start: number, end: number): void {
        const isValid =
            Number.isInteger(start) &&
            Number.isInteger(end) &&
            0 <= start &&
            start <= end &&
            end <= this.length;
        if (!isValid) {
            throw new RangeError(
                `${String(start)}..${String(end)} is not a range within 0..${String(this.length)}`,
            );
        }
    }
}
