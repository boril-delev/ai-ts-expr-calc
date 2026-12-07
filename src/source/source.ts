import type { Position } from "./position.ts";

export class Source {
    readonly #codePoints: readonly string[];

    readonly #start: Position;

    constructor(text: string, start: Position = { column: 1 }) {
        this.#codePoints = Array.from(text);
        this.#start = start;
    }

    get length(): number {
        return this.#codePoints.length;
    }

    at(index: number): string | undefined {
        return this.#codePoints[index];
    }

    slice(start: number, end: number): string {
        this.#checkRange(start, end);
        return this.#codePoints.slice(start, end).join("");
    }

    positionAt(index: number): Position {
        this.#checkRange(index, index);
        return { column: this.#start.column + index };
    }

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
