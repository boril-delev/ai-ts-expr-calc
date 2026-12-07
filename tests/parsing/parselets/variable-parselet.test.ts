import { describe, expect, it } from "vitest";
import { VariableParselet } from "#/parsing/parselets/variable-parselet.ts";
import { Parser } from "#/parsing/parser.ts";
import { Scanner } from "#/scanning/scanner.ts";
import type { Token } from "#/scanning/token.ts";
import { Source } from "#/source/source.ts";

/** A parser for the parselet to call back, which it never does. */
const parser = new Parser(new Scanner(new Source("")));

describe("VariableParselet", () => {
    it("parses a keyword into its variable, at the keyword's position", () => {
        const keyword: Token = {
            kind: "result",
            text: "result",
            position: { column: 3 },
        };
        expect(new VariableParselet("result").parse(parser, keyword)).toEqual({
            kind: "variable",
            variable: "result",
            position: { column: 3 },
        });
    });

    it("refers to its own variable, whatever the keyword's text", () => {
        const keyword: Token = {
            kind: "result",
            text: "ans",
            position: { column: 1 },
        };
        expect(
            new VariableParselet("result").parse(parser, keyword),
        ).toMatchObject({ variable: "result" });
    });
});
