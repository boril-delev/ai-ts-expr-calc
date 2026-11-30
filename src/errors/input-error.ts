import type { Position } from "#/source/position.ts";

/**
 * An error in the user's input, such as an unexpected character.
 *
 * The message describes the error without its position, in lowercase and
 * without a final period, such as `unexpected character "$"`.
 */
export class InputError extends Error {
    override readonly name = "InputError";

    /** Where the error was found. */
    readonly position: Position;

    constructor(message: string, position: Position) {
        super(message);
        this.position = position;
    }
}
