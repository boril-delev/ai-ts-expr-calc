import { describe, expect, it } from "vitest";
import type { Grammar } from "#/parsing/grammar.ts";
import { InfixOperatorParselet } from "#/parsing/parselets/infix-operator-parselet.ts";
import { NumberParselet } from "#/parsing/parselets/number-parselet.ts";
import type { PrefixParselet } from "#/parsing/parselets/parselet.ts";
import { PrefixOperatorParselet } from "#/parsing/parselets/prefix-operator-parselet.ts";
import { Parser } from "#/parsing/parser.ts";
import { Scanner } from "#/scanning/scanner.ts";
import type { TokenKind } from "#/scanning/token.ts";
import { Source } from "#/source/source.ts";
import type { Expression } from "#/syntax-tree/expression.ts";

/**
 * Numbers, and `+` and `-` as prefix operators of precedence 2. As infix
 * operators, `*` binds more tightly, `-` as tightly and `+` less tightly.
 */
const GRAMMAR: Grammar = {
    prefix: new Map<TokenKind, PrefixParselet>([
        ["number", new NumberParselet()],
        ["plus", new PrefixOperatorParselet("plus", 2)],
        ["minus", new PrefixOperatorParselet("negate", 2)],
    ]),
    infix: new Map([
        ["multiply", new InfixOperatorParselet("multiply", 3, "left")],
        ["minus", new InfixOperatorParselet("subtract", 2, "left")],
        ["plus", new InfixOperatorParselet("add", 1, "left")],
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

describe("PrefixOperatorParselet", () => {
    it("parses an operator and its operand", () => {
        expect(parse("-2")).toBe("(negate 2)");
        expect(parse("+2")).toBe("(plus 2)");
    });

    it("parses an operand that starts with another prefix operator", () => {
        expect(parse("--2")).toBe("(negate (negate 2))");
        expect(parse("+-2")).toBe("(plus (negate 2))");
    });

    it("takes the operators that bind more tightly into its operand", () => {
        expect(parse("-2 * 3")).toBe("(negate (multiply 2 3))");
    });

    it("leaves out of its operand the operators that bind as or less tightly", () => {
        expect(parse("-2 - 3")).toBe("(subtract (negate 2) 3)");
        expect(parse("-2 + 3")).toBe("(add (negate 2) 3)");
    });

    it("can start the operand of an operator that binds more tightly", () => {
        expect(parse("2 * -3")).toBe("(multiply 2 (negate 3))");
    });
});
