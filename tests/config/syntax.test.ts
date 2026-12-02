import { describe, expect, it } from "vitest";
import { isWhitespace } from "#/config/syntax.ts";

describe("isWhitespace", () => {
    it.each([
        [" ", "a space"],
        ["\t", "a tab"],
    ])("is true for %j (%s)", (codePoint) => {
        expect(isWhitespace(codePoint)).toBe(true);
    });

    it.each([
        ["1", "a digit"],
        ["+", "a symbol"],
        ["\n", "a line feed"],
        // Whitespace in Unicode, but not in the syntax
        [" ", "a no-break space"],
        ["　", "an ideographic space"],
    ])("is false for %j (%s)", (codePoint) => {
        expect(isWhitespace(codePoint)).toBe(false);
    });
});
