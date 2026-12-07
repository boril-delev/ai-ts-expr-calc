import { describe, expect, it } from "vitest";
import { SYMBOLS } from "#/config/syntax.ts";
import { describeToken, describeTokenKind } from "#/parsing/describe-token.ts";
import type { Token, TokenKind } from "#/scanning/token.ts";

describe("describeToken", () => {
    it("quotes the text of a number, as typed", () => {
        const token: Token = {
            kind: "number",
            text: "00.50",
            value: 0.5,
            position: { column: 1 },
        };
        expect(describeToken(token)).toBe('"00.50"');
    });

    it("quotes the text of a symbol", () => {
        const token: Token = {
            kind: "power",
            text: "**",
            position: { column: 1 },
        };
        expect(describeToken(token)).toBe('"**"');
    });

    it("quotes the text of a keyword", () => {
        const token: Token = {
            kind: "result",
            text: "result",
            position: { column: 1 },
        };
        expect(describeToken(token)).toBe('"result"');
    });

    it("describes the end token as the end of the input", () => {
        const token: Token = { kind: "end", text: "", position: { column: 1 } };
        expect(describeToken(token)).toBe("the end of the input");
    });
});

describe("describeTokenKind", () => {
    it.each<[TokenKind, string]>([
        ["close-paren", '")"'],
        ["power", '"**"'],
        ["result", '"result"'],
        ["number", "a number"],
        ["end", "the end of the input"],
    ])("describes %s as %s", (kind, description) => {
        expect(describeTokenKind(kind)).toBe(description);
    });

    it("quotes the first symbol that makes the kind", () => {
        const symbols = { "×": "multiply", "*": "multiply" } as const;
        expect(describeTokenKind("multiply", symbols)).toBe('"×"');
    });

    it("throws if no symbol makes the kind", () => {
        expect(() => describeTokenKind("close-paren", { "+": "plus" })).toThrow(
            'no symbol makes "close-paren" tokens',
        );
    });

    it("quotes the first keyword that makes the kind", () => {
        const keywords = { ans: "result", result: "result" } as const;
        expect(describeTokenKind("result", SYMBOLS, keywords)).toBe('"ans"');
    });

    it("throws if no keyword makes the kind", () => {
        expect(() => describeTokenKind("result", SYMBOLS, {})).toThrow(
            'no keyword makes "result" tokens',
        );
    });
});
