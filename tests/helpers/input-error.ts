import { InputError } from "#/errors/input-error.ts";
import type { Note } from "#/errors/note.ts";

interface MessageAndColumn {
    message: string;
    column: number;
}

/**
 * Runs `action`, and returns the message and column of the InputError that it
 * throws, and those of its notes, so that a test can compare them all at once.
 * It leaves out `notes` if there are none, so that comparing just a message
 * and a column also checks that the error has no notes.
 *
 * @throws {Error} If `action` throws nothing. Any other error that it throws
 *     is thrown again.
 */
export function inputErrorOf(
    action: () => unknown,
): MessageAndColumn & { notes?: MessageAndColumn[] } {
    try {
        action();
    } catch (error) {
        if (error instanceof InputError) {
            const reported = messageAndColumnOf(error);
            return error.notes.length === 0
                ? reported
                : { ...reported, notes: error.notes.map(messageAndColumnOf) };
        }
        throw error;
    }
    throw new Error("The action did not throw");
}

function messageAndColumnOf(reported: InputError | Note): MessageAndColumn {
    return { message: reported.message, column: reported.position.column };
}
