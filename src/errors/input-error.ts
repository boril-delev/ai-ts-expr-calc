import type { Position } from "#/source/position.ts";
import type { Note } from "./note.ts";

/**
 * The message describes the error without its position, in lowercase and
 * without a final period, such as `unexpected character "$"`.
 */
export class InputError extends Error {
    override readonly name = "InputError";

    readonly position: Position;

    /**
     * Other places in the input that the error is about, such as where an
     * unclosed parenthesis was opened.
     */
    readonly notes: readonly Note[];

    constructor(
        message: string,
        position: Position,
        notes: readonly Note[] = [],
    ) {
        super(message);
        this.position = position;
        this.notes = notes;
    }
}
