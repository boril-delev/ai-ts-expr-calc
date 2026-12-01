import { describe, expect, it } from "vitest";
import type { Grammar } from "#/parsing/grammar.ts";
import { InfixOperatorParselet } from "#/parsing/parselets/infix-operator-parselet.ts";
import { NumberParselet } from "#/parsing/parselets/number-parselet.ts";
import { Parser } from "#/parsing/parser.ts";
import { Scanner } from "#/scanning/scanner.ts";
import { Source } from "#/source/source.ts";
import type { Expression } from "#/syntax-tree/expression.ts";

/**
 * Numbers, and from the most tightly binding operator to the least: `**`,
 * which groups from the right, then `*` and then `-`, which group from the
 * left.
 */
const GRAMMAR: Grammar = {
    prefix: new Map([["number", new NumberParselet()]]),
    infix: new Map([
        ["power", new InfixOperatorParselet("power", 3, "right")],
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

describe("InfixOperatorParselet", () => {
    it("has the precedence that it is given", () => {
        const parselet = new InfixOperatorParselet("add", 3, "left");
        expect(parselet.precedence).toBe(3);
    });

    it("parses an operator and its right operand", () => {
        expect(parse("1 - 2")).toBe("(subtract 1 2)");
    });

    it("groups a chain of left-associative operators from the left", () => {
        expect(parse("1 - 2 - 3")).toBe("(subtract (subtract 1 2) 3)");
    });

    it("groups a chain of right-associative operators from the right", () => {
        expect(parse("2 ** 3 ** 2")).toBe("(power 2 (power 3 2))");
    });

    it("takes the operators that bind more tightly into its right operand", () => {
        expect(parse("1 - 2 * 3")).toBe("(subtract 1 (multiply 2 3))");
        expect(parse("2 * 3 ** 2")).toBe("(multiply 2 (power 3 2))");
    });

    it("leaves out of its right operand the operators that bind less tightly", () => {
        expect(parse("1 * 2 - 3")).toBe("(subtract (multiply 1 2) 3)");
        // Even though `**` groups from the right
        expect(parse("2 ** 3 * 4")).toBe("(multiply (power 2 3) 4)");
    });
});
