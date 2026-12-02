import { describe, expect, it } from "vitest";
import { InputError } from "#/errors/input-error.ts";
import { Note } from "#/errors/note.ts";

describe("InputError", () => {
    it("is an Error with a name, a message and a position", () => {
        const error = new InputError('unexpected character "$"', { column: 3 });
        expect(error).toBeInstanceOf(Error);
        expect(error.name).toBe("InputError");
        expect(error.message).toBe('unexpected character "$"');
        expect(error.position).toEqual({ column: 3 });
        expect(String(error)).toBe('InputError: unexpected character "$"');
    });

    it("has no notes unless it is given some", () => {
        const error = new InputError('unexpected character "$"', { column: 3 });
        expect(error.notes).toEqual([]);
    });

    it("has the notes that it is given, in order", () => {
        const notes = [
            new Note("first note", { column: 1 }),
            new Note("second note", { column: 2 }),
        ];
        const error = new InputError(
            "unclosed parenthesis",
            { column: 7 },
            notes,
        );
        expect(error.notes).toEqual(notes);
    });
});
