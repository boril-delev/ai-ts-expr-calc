import { describe, expect, it } from "vitest";
import { InputError } from "#/errors/input-error.ts";
import type { Grammar } from "#/parsing/grammar.ts";
import { GroupParselet } from "#/parsing/parselets/group-parselet.ts";
import { InfixOperatorParselet } from "#/parsing/parselets/infix-operator-parselet.ts";
import { NumberParselet } from "#/parsing/parselets/number-parselet.ts";
import type { PrefixParselet } from "#/parsing/parselets/parselet.ts";
import { Parser } from "#/parsing/parser.ts";
import { Scanner } from "#/scanning/scanner.ts";
import type { TokenKind } from "#/scanning/token.ts";
import { Source } from "#/source/source.ts";
import type { Expression } from "#/syntax-tree/expression.ts";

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

/** Writes `expression` as an S-expression, such as `(add 1 (multiply 2 3))`. */
function toSExpression(expression: Expression): string {
    switch (expression.kind) {
    case "number":
        return String(expression.value);
    case "unary":
        return `(${expression.operator} ${toSExpression(expression.operand)})`;
    case "binary": {
        const left = toSExpression(expression.left);
        const right = toSExpression(expression.right);
        return `(${expression.operator} ${left} ${right})`;
    }
    }
}

/** Parses `text` with `GRAMMAR` and writes the expression as an S-expression. */
function parse(text: string): string {
    const parser = new Parser(new Scanner(new Source(text)), GRAMMAR);
    return toSExpression(parser.parse());
}

/** Parses `text` and returns the message and column of the error it throws. */
function parseError(text: string): { message: string; column: number } {
    try {
        parse(text);
    } catch (error) {
        if (error instanceof InputError) {
            return { message: error.message, column: error.position.column };
        }
        throw error;
    }
    throw new Error(`Parsing ${JSON.stringify(text)} did not throw`);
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
        ["(1", 'expected ")", but found the end of the input', 3],
        ["((1)", 'expected ")", but found the end of the input', 5],
        ["(1 2)", 'expected ")", but found "2"', 4],
        ["()", 'expected an expression, but found ")"', 2],
    ])("rejects %j: %s at column %i", (text, message, column) => {
        expect(parseError(text)).toEqual({ message, column });
    });
});
