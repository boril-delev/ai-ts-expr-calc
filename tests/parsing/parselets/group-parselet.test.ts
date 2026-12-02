import { describe, expect, it } from "vitest";
import type { Grammar } from "#/parsing/grammar.ts";
import { GroupParselet } from "#/parsing/parselets/group-parselet.ts";
import { InfixOperatorParselet } from "#/parsing/parselets/infix-operator-parselet.ts";
import { NumberParselet } from "#/parsing/parselets/number-parselet.ts";
import type { PrefixParselet } from "#/parsing/parselets/parselet.ts";
import { Parser } from "#/parsing/parser.ts";
import { Scanner } from "#/scanning/scanner.ts";
import type { TokenKind } from "#/scanning/token.ts";
import { Source } from "#/source/source.ts";
import { inputErrorOf } from "#tests/helpers/input-error.ts";
import { toSExpression } from "#tests/helpers/syntax-tree.ts";

/** Numbers, groups, and `*` and `-`, with `*` binding more tightly. */
const GRAMMAR: Grammar = {
    prefix: new Map<TokenKind, PrefixParselet>([
        ["number", new NumberParselet()],
        ["open-paren", new GroupParselet()],
    ]),
    infix: new Map([
        ["multiply", new InfixOperatorParselet("multiply", 2, "left")],
        ["minus", new InfixOperatorParselet("subtract", 1, "left")],
    ]),
};

function parse(text: string): string {
    const parser = new Parser(new Scanner(new Source(text)), GRAMMAR);
    return toSExpression(parser.parse());
}

describe("GroupParselet", () => {
    it("parses the expression in the parentheses, leaving no node for them", () => {
        expect(parse("(1)")).toBe("1");
        expect(parse("((1))")).toBe("1");
    });

    it("parses every operator in the parentheses", () => {
        expect(parse("(1 - 2)")).toBe("(subtract 1 2)");
        expect(parse("(1 - 2 * 3 - 4)")).toBe(
            "(subtract (subtract 1 (multiply 2 3)) 4)",
        );
    });

    it("makes the expression in the parentheses one operand", () => {
        expect(parse("2 * (3 - 1)")).toBe("(multiply 2 (subtract 3 1))");
        expect(parse("1 - (2 - 3)")).toBe("(subtract 1 (subtract 2 3))");
    });

    it.each([
        ["(1 2)", 'expected an operator or ")", but found "2"', 4],
        ["()", 'expected an expression, but found ")"', 2],
    ])("rejects %j: %s at column %i", (text, message, column) => {
        expect(inputErrorOf(() => parse(text))).toEqual({ message, column });
    });

    it.each([
        ["(1", 3, 1],
        ["((1)", 5, 1],
    ])(
        "rejects %j as an unclosed parenthesis at the end of the input (column %i), with a note at the parenthesis (column %i)",
        (text, column, noteColumn) => {
            expect(inputErrorOf(() => parse(text))).toEqual({
                message: "unclosed parenthesis",
                column,
                notes: [
                    { message: "parenthesis opened here", column: noteColumn },
                ],
            });
        },
    );
});
