import type { Position } from "#/source/position.ts";

/**
 * The message describes the error without its position, in lowercase and
 * without a final period, such as `unexpected character "$"`.
 */
export class InputError extends Error {
    override readonly name = "InputError";

    readonly position: Position;

    constructor(message: string, position: Position) {
        super(message);
        this.position = position;
    }
}
