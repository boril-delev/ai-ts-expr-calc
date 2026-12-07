import { describe, expect, it } from "vitest";
import {
    DIGITS,
    isIdentifierPart,
    isIdentifierStart,
    isWhitespace,
    keywordOf,
    KEYWORDS,
    keywordsOf,
    symbolOf,
    SYMBOLS,
} from "#/config/syntax.ts";

describe("SYMBOLS", () => {
    it.each(Object.keys(SYMBOLS))(
        "has %j, which can't start an identifier",
        (symbol) => {
            const [first = ""] = Array.from(symbol);
            expect(isIdentifierStart(first)).toBe(false);
        },
    );
});

describe("KEYWORDS", () => {
    it.each(Object.keys(KEYWORDS))(
        "has %j, which is an identifier",
        (keyword) => {
            const [first = "", ...rest] = Array.from(keyword);
            expect(isIdentifierStart(first)).toBe(true);
            expect(rest.every(isIdentifierPart)).toBe(true);
        },
    );

    it("makes kinds of token that symbols, numbers and the end don't", () => {
        const keywordKinds = new Set<string>(Object.values(KEYWORDS));
        const symbolKinds = new Set<string>(Object.values(SYMBOLS));
        expect(keywordKinds.isDisjointFrom(symbolKinds)).toBe(true);
        for (const kinds of [keywordKinds, symbolKinds]) {
            expect(kinds.has("number")).toBe(false);
            expect(kinds.has("end")).toBe(false);
        }
    });
});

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

describe("keywordOf", () => {
    it("returns the keyword that makes the kind", () => {
        expect(keywordOf("result")).toBe("result");
    });

    it("returns the first one of several", () => {
        const keywords = { ans: "result", result: "result" } as const;
        expect(keywordOf("result", keywords)).toBe("ans");
    });

    it("throws if no keyword makes the kind", () => {
        expect(() => keywordOf("result", {})).toThrow(
            'no keyword makes "result" tokens',
        );
    });
});

describe("keywordsOf", () => {
    it("returns the keyword that makes the kind", () => {
        expect(keywordsOf("result")).toEqual(["result"]);
    });

    it("returns every one of several, in order", () => {
        const keywords = { ans: "result", result: "result" } as const;
        expect(keywordsOf("result", keywords)).toEqual(["ans", "result"]);
    });

    it("returns none if no keyword makes the kind", () => {
        expect(keywordsOf("result", {})).toEqual([]);
    });
});

/** Code points that can start an identifier, so they can also follow its start. */
const START_CASES: [string, string][] = [
    ["r", "a lowercase letter"],
    ["R", "an uppercase letter"],
    ["é", "an accented letter"],
    ["я", "a Cyrillic letter"],
    ["𝐱", "a letter outside the Basic Multilingual Plane"],
    ["_", "an underscore"],
];

/** The digits of numbers, which can be in an identifier, but not first. */
const DIGIT_CASES = Array.from(DIGITS, (digit): [string, string] => [
    digit,
    "a digit",
]);

/** Code points that can't be anywhere in an identifier. */
const OTHER_CASES: [string, string][] = [
    ["+", "a symbol"],
    [".", "the decimal point"],
    [" ", "a space"],
    ["́", "a combining mark"],
    ["🙂", "an emoji"],
    // Only ASCII digits are digits: this is an Arabic-Indic digit one.
    ["١", "a digit of another script"],
];

describe("isIdentifierStart", () => {
    it.each(START_CASES)("is true for %j (%s)", (codePoint) => {
        expect(isIdentifierStart(codePoint)).toBe(true);
    });

    it.each([...DIGIT_CASES, ...OTHER_CASES])(
        "is false for %j (%s)",
        (codePoint) => {
            expect(isIdentifierStart(codePoint)).toBe(false);
        },
    );
});

describe("isIdentifierPart", () => {
    it.each([...START_CASES, ...DIGIT_CASES])(
        "is true for %j (%s)",
        (codePoint) => {
            expect(isIdentifierPart(codePoint)).toBe(true);
        },
    );

    it.each(OTHER_CASES)("is false for %j (%s)", (codePoint) => {
        expect(isIdentifierPart(codePoint)).toBe(false);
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
