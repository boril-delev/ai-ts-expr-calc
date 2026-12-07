import { InputError } from "#/errors/input-error.ts";
import type { Note } from "#/errors/note.ts";

interface MessageAndColumn {
    message: string;
    column: number;
}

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
