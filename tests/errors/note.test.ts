import { describe, expect, it } from "vitest";
import { Note } from "#/errors/note.ts";

describe("Note", () => {
    it("has a message and a position", () => {
        const note = new Note("parenthesis opened here", { column: 1 });
        expect(note.message).toBe("parenthesis opened here");
        expect(note.position).toEqual({ column: 1 });
    });
});
