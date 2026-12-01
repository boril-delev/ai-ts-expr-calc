import { describe, expect, it } from "vitest";
import { NumberParselet } from "#/parsing/parselets/number-parselet.ts";
import { Parser } from "#/parsing/parser.ts";
import { Scanner } from "#/scanning/scanner.ts";
import type { Token } from "#/scanning/token.ts";
import { Source } from "#/source/source.ts";

/** A parser for the parselet to call back, which it never does. */
const parser = new Parser(new Scanner(new Source("")));

describe("NumberParselet", () => {
    it("parses a number token into the number's value", () => {
        const token: Token = {
            kind: "number",
            text: "00.50",
            value: 0.5,
            position: { column: 3 },
        };
        expect(new NumberParselet().parse(parser, token)).toEqual({
            kind: "number",
            value: 0.5,
        });
    });

    it("throws for a token that is not a number", () => {
        const token: Token = {
            kind: "plus",
            text: "+",
            position: { column: 1 },
        };
        expect(() => new NumberParselet().parse(parser, token)).toThrow(
            'cannot parse a "plus" token as a number',
        );
    });
});
