import { describe, expect, it } from "vitest";
import { InputError } from "#/errors/input-error.ts";
import { Note } from "#/errors/note.ts";
import { formatError } from "#/repl/format-error.ts";

describe("formatError", () => {
    it("formats an error in the input with its column", () => {
        const error = new InputError('unexpected character "$"', { column: 5 });
        expect(formatError(error)).toBe(
            'col 5: error: unexpected character "$"',
        );
    });

    it("formats each note on a line of its own after the error, with its column", () => {
        const error = new InputError("unclosed parenthesis", { column: 9 }, [
            new Note("first note", { column: 1 }),
            new Note("second note", { column: 4 }),
        ]);
        expect(formatError(error)).toBe(
            "col 9: error: unclosed parenthesis\n" +
                "col 1: note: first note\n" +
                "col 4: note: second note",
        );
    });
});
