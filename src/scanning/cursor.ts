import type { Position } from "#/source/position.ts";
import { Source } from "#/source/source.ts";

export class Cursor {
    readonly #source: Source;

    #index = 0;

    constructor(source: Source) {
        this.#source = source;
    }

    get index(): number {
        return this.#index;
    }

    get position(): Position {
        return this.#source.positionAt(this.#index);
    }

    get isAtEnd(): boolean {
        return this.#index === this.#source.length;
    }

    peek(): string | undefined {
        return this.#source.at(this.#index);
    }

    nextIs(predicate: (codePoint: string) => boolean): boolean {
        const codePoint = this.peek();
        return codePoint !== undefined && predicate(codePoint);
    }

    lookahead(count: number): string | undefined {
        const end = this.#index + count;
        return end <= this.#source.length
            ? this.#source.slice(this.#index, end)
            : undefined;
    }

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

    skipWhile(predicate: (codePoint: string) => boolean): void {
        while (this.nextIs(predicate)) {
            this.#index++;
        }
    }

    textFrom(start: number): string {
        return this.#source.slice(start, this.#index);
    }

    rest(): Source {
        return new Source(
            this.#source.slice(this.#index, this.#source.length),
            this.position,
        );
    }
}
