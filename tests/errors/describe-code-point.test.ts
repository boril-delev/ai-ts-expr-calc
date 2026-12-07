import { describe, expect, it } from "vitest";
import { describeCodePoint } from "#/errors/describe-code-point.ts";

describe("describeCodePoint", () => {
    it.each([
        ["x", '"x"'],
        ["$", '"$"'],
        ["🙂", '"🙂"'],
        ["١", '"١"'],
    ])("quotes %s, which is visible", (codePoint, description) => {
        expect(describeCodePoint(codePoint)).toBe(description);
    });

    it.each([
        [" ", "U+00A0"],
        ["​", "U+200B"],
        ["́", "U+0301"],
        ["\n", "U+000A"],
        ["\u0000", "U+0000"],
        ["\uD800", "U+D800"],
        ["\u{E0001}", "U+E0001"],
    ])("shows %j, which is invisible, as %s", (codePoint, description) => {
        expect(describeCodePoint(codePoint)).toBe(description);
    });

    it.each(["", "ab", "e\u0301"])(
        "throws a RangeError for %j, which is not one code point",
        (text) => {
            expect(() => describeCodePoint(text)).toThrow(RangeError);
        },
    );

    it("says which string is not one code point", () => {
        expect(() => describeCodePoint("ab")).toThrow(
            '"ab" is not one code point',
        );
    });
});
