import type { Position } from "#/source/position.ts";

export class Note {
    readonly message: string;

    readonly position: Position;

    constructor(message: string, position: Position) {
        this.message = message;
        this.position = position;
    }
}
