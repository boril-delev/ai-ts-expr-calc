import { describe, expect, it } from "vitest";
import { isWhitespace, symbolOf } from "#/config/syntax.ts";

describe("symbolOf", () => {
    it("returns the symbol that makes the kind", () => {
        expect(symbolOf("power")).toBe("**");
        expect(symbolOf("open-paren")).toBe("(");
    });

    it("returns the first one of several", () => {
        const symbols = { "×": "multiply", "*": "multiply" } as const;
        expect(symbolOf("multiply", symbols)).toBe("×");
    });

    it("throws if no symbol makes the kind", () => {
        expect(() => symbolOf("close-paren", { "+": "plus" })).toThrow(
            'no symbol makes "close-paren" tokens',
        );
    });
});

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
