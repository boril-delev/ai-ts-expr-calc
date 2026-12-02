import type { InputError } from "#/errors/input-error.ts";
import type { Position } from "#/source/position.ts";

/**
 * Formats an error in the input with the column where it was found, such as
 * `col 3: error: unexpected character "$"`. Each of its notes follows on a
 * line of its own, such as `col 1: note: parenthesis opened here`.
 */
export function formatError(error: InputError): string {
    const lines = [
        formatLine("error", error.message, error.position),
        ...error.notes.map((note) =>
            formatLine("note", note.message, note.position),
        ),
    ];
    return lines.join("\n");
}

function formatLine(
    label: "error" | "note",
    message: string,
    position: Position,
): string {
    return `col ${String(position.column)}: ${label}: ${message}`;
}
