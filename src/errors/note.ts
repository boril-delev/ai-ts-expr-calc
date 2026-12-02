import type { Position } from "#/source/position.ts";

/**
 * Points to another place in the input that an error is about, such as the
 * parenthesis that an unclosed parenthesis error leaves open. Like an error's
 * message, the message leaves out the position, starts in lowercase and has no
 * final period, such as `parenthesis opened here`.
 */
export class Note {
    readonly message: string;

    readonly position: Position;

    constructor(message: string, position: Position) {
        this.message = message;
        this.position = position;
    }
}
