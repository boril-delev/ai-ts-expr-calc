import { describe, expect, it } from "vitest";
import { describeCodePoint } from "#/errors/describe-code-point.ts";

describe("describeCodePoint", () => {
    it.each([
        ["x", '"x"'],
        ["$", '"$"'],
        ["🙂", '"🙂"'],
        // An Arabic-Indic digit one
        ["١", '"١"'],
    ])("quotes %s, which is visible", (codePoint, description) => {
        expect(describeCodePoint(codePoint)).toBe(description);
    });

    it.each([
        // A no-break space
        [" ", "U+00A0"],
        // A zero-width space
        ["​", "U+200B"],
        // A combining acute accent
        ["́", "U+0301"],
        ["\n", "U+000A"],
        ["\u0000", "U+0000"],
        // A lone surrogate
        ["\uD800", "U+D800"],
        // A language tag, outside the BMP
        ["\u{E0001}", "U+E0001"],
    ])("shows %j, which is invisible, as %s", (codePoint, description) => {
        expect(describeCodePoint(codePoint)).toBe(description);
    });

    it.each([
        "",
        "ab",
        // "é" written as an "e" and a combining acute accent
        "e\u0301",
    ])("throws a RangeError for %j, which is not one code point", (text) => {
        expect(() => describeCodePoint(text)).toThrow(RangeError);
    });

    it("says which string is not one code point", () => {
        expect(() => describeCodePoint("ab")).toThrow(
            '"ab" is not one code point',
        );
    });
});
