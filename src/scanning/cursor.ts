import type { Position } from "#/source/position.ts";
import type { Source } from "#/source/source.ts";

/**
 * The scanners' place in a source. They move it forward, one or more code
 * points at a time, as they consume the source. It never moves back.
 */
export class Cursor {
    readonly #source: Source;

    #index = 0;

    constructor(source: Source) {
        this.#source = source;
    }

    /** The index of the next code point. */
    get index(): number {
        return this.#index;
    }

    /** The position of the next code point, or the end position at the end. */
    get position(): Position {
        return this.#source.positionAt(this.#index);
    }

    /** Whether every code point has been consumed. */
    get isAtEnd(): boolean {
        return this.#index === this.#source.length;
    }

    /** Returns the next code point, or `undefined` at the end. */
    peek(): string | undefined {
        return this.#source.at(this.#index);
    }

    /** Whether there is a next code point and it satisfies `predicate`. */
    nextIs(predicate: (codePoint: string) => boolean): boolean {
        const codePoint = this.peek();
        return codePoint !== undefined && predicate(codePoint);
    }

    /**
     * Returns the text of the next `count` code points without consuming
     * them, or `undefined` if fewer are left.
     */
    lookahead(count: number): string | undefined {
        const end = this.#index + count;
        return end <= this.#source.length
            ? this.#source.slice(this.#index, end)
            : undefined;
    }

    /**
     * Consumes the next `count` code points.
     *
     * @throws {RangeError} Unless `count` is an integer from 0 to the number
     *     of code points left.
     */
    advance(count = 1): void {
        const end = this.#index + count;
        if (
            !Number.isInteger(count) ||
            count < 0 ||
            end > this.#source.length
        ) {
            throw new RangeError(
                `cannot advance by ${String(count)} with ${String(this.#source.length - this.#index)} code points left`,
            );
        }
        this.#index = end;
    }

    /** Consumes code points for as long as they satisfy `predicate`. */
    skipWhile(predicate: (codePoint: string) => boolean): void {
        while (this.nextIs(predicate)) {
            this.#index++;
        }
    }

    /** Returns the text of the code points from `start` up to the cursor. */
    textFrom(start: number): string {
        return this.#source.slice(start, this.#index);
    }
}
