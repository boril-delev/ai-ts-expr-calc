import type { InputError } from "#/errors/input-error.ts";
import type { Position } from "#/source/position.ts";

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
