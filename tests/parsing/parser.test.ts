import { describe, expect, it } from "vitest";
import { InputError } from "#/errors/input-error.ts";
import { Parser } from "#/parsing/parser.ts";
import { Scanner } from "#/scanning/scanner.ts";
import { Source } from "#/source/source.ts";
import type { Expression } from "#/syntax-tree/expression.ts";

/** Returns a parser at the start of `text`, with the default grammar. */
function parserOf(text: string): Parser {
    return new Parser(new Scanner(new Source(text)));
}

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

/** Parses `text` and writes the expression as an S-expression. */
function parse(text: string): string {
    return toSExpression(parserOf(text).parse());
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

describe("Parser", () => {
    it("parses an expression into a syntax tree", () => {
        expect(parserOf("1 + -2").parse()).toEqual({
            kind: "binary",
            operator: "add",
            left: { kind: "number", value: 1 },
            right: {
                kind: "unary",
                operator: "negate",
                operand: { kind: "number", value: 2 },
            },
        });
    });

    it.each([
        ["1 + 2 * 3", "(add 1 (multiply 2 3))"],
        ["2 ** 3 ** 2", "(power 2 (power 3 2))"],
        ["-2 ** 2", "(negate (power 2 2))"],
        ["(-2) ** 2", "(power (negate 2) 2)"],
        ["2 ** -1", "(power 2 (negate 1))"],
        ["1 / 0", "(divide 1 0)"],
    ])("parses the README's example %s as %s", (text, expected) => {
        expect(parse(text)).toBe(expected);
    });

    it.each([
        ["7", "7"],
        ["00.50", "0.5"],
        ["(7)", "7"],
        ["((7))", "7"],
        [" 1+2 *\t3 ", "(add 1 (multiply 2 3))"],
    ])("parses %j as %s", (text, expected) => {
        expect(parse(text)).toBe(expected);
    });

    describe("precedence", () => {
        it.each([
            ["1 * 2 + 3", "(add (multiply 1 2) 3)"],
            ["1 - 2 / 4", "(subtract 1 (divide 2 4))"],
            ["1 + 2 * 3 - 4", "(subtract (add 1 (multiply 2 3)) 4)"],
            ["2 * 3 ** 2", "(multiply 2 (power 3 2))"],
            ["2 ** 3 / 2", "(divide (power 2 3) 2)"],
            ["-2 * 3", "(multiply (negate 2) 3)"],
            ["2 * -3", "(multiply 2 (negate 3))"],
            ["(1 + 2) * 3", "(multiply (add 1 2) 3)"],
            ["2 ** (1 + 1)", "(power 2 (add 1 1))"],
        ])("parses %s as %s", (text, expected) => {
            expect(parse(text)).toBe(expected);
        });
    });

    describe("associativity", () => {
        it.each([
            ["1 - 2 - 3", "(subtract (subtract 1 2) 3)"],
            ["1 - 2 + 3", "(add (subtract 1 2) 3)"],
            ["8 / 4 / 2", "(divide (divide 8 4) 2)"],
            ["8 / 4 * 2", "(multiply (divide 8 4) 2)"],
            ["2 ** 2 ** 3 ** 2", "(power 2 (power 2 (power 3 2)))"],
            ["(2 ** 3) ** 2", "(power (power 2 3) 2)"],
        ])("parses %s as %s", (text, expected) => {
            expect(parse(text)).toBe(expected);
        });
    });

    describe("prefix operators", () => {
        it.each([
            ["+2", "(plus 2)"],
            ["--2", "(negate (negate 2))"],
            ["+-2", "(plus (negate 2))"],
            ["-(-2)", "(negate (negate 2))"],
            ["1 - -2", "(subtract 1 (negate 2))"],
            ["1--2", "(subtract 1 (negate 2))"],
            ["-2 ** -2", "(negate (power 2 (negate 2)))"],
            ["2 ** -2 ** 2", "(power 2 (negate (power 2 2)))"],
            ["2 ** -1 * 3", "(multiply (power 2 (negate 1)) 3)"],
            ["-(-2) ** 2", "(negate (power (negate 2) 2))"],
        ])("parses %s as %s", (text, expected) => {
            expect(parse(text)).toBe(expected);
        });
    });

    describe("parseExpression", () => {
        it("takes in every operator at the default precedence", () => {
            const parser = parserOf("1 + 2 ** 3 ) 4");
            expect(toSExpression(parser.parseExpression())).toBe(
                "(add 1 (power 2 3))",
            );
            expect(parser.tokens.peek()).toMatchObject({ kind: "close-paren" });
        });

        it("stops before an operator that binds as or less tightly than the precedence", () => {
            const parser = parserOf("1 * 2 + 3");
            expect(toSExpression(parser.parseExpression(1))).toBe(
                "(multiply 1 2)",
            );
            expect(parser.tokens.peek()).toMatchObject({ kind: "plus" });
        });

        it("starts with a prefix operator, whatever the precedence", () => {
            const parser = parserOf("-2");
            expect(toSExpression(parser.parseExpression(4))).toBe("(negate 2)");
        });
    });

    describe("errors", () => {
        it.each([
            ["", "expected an expression, but found the end of the input", 1],
            [
                " \t ",
                "expected an expression, but found the end of the input",
                4,
            ],
            [
                "1 +",
                "expected an expression, but found the end of the input",
                4,
            ],
            ["-", "expected an expression, but found the end of the input", 2],
            ["(", "expected an expression, but found the end of the input", 2],
            ["1 + * 2", 'expected an expression, but found "*"', 5],
            ["* 2", 'expected an expression, but found "*"', 1],
            // Whitespace can't go inside a `**`.
            ["2 * * 3", 'expected an expression, but found "*"', 5],
            ["1 ** ** 2", 'expected an expression, but found "**"', 6],
            [")", 'expected an expression, but found ")"', 1],
            ["()", 'expected an expression, but found ")"', 2],
            ["(1 + 2", 'expected ")", but found the end of the input', 7],
            ["(1 2)", 'expected ")", but found "2"', 4],
            // Whitespace can't go inside a number.
            ["1 2", 'expected the end of the input, but found "2"', 3],
            ["1 )", 'expected the end of the input, but found ")"', 3],
            ["(1))", 'expected the end of the input, but found ")"', 4],
            ["2 (3)", 'expected the end of the input, but found "("', 3],
        ])("rejects %j: %s at column %i", (text, message, column) => {
            expect(parseError(text)).toEqual({ message, column });
        });

        it("reports the first error, without scanning past it", () => {
            expect(parseError("1 + * $")).toEqual({
                message: 'expected an expression, but found "*"',
                column: 5,
            });
            expect(parseError("1 2 $")).toEqual({
                message: 'expected the end of the input, but found "2"',
                column: 3,
            });
        });

        it("passes on the scanner's errors", () => {
            expect(parseError("1 + $")).toEqual({
                message: 'unexpected character "$"',
                column: 5,
            });
            expect(parseError("(2 + 5.")).toEqual({
                message: 'expected a digit after "."',
                column: 7,
            });
        });
    });
});
