import type { Position } from "#/source/position.ts";
import type { Note } from "./note.ts";

export class InputError extends Error {
    override readonly name = "InputError";

    readonly position: Position;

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
