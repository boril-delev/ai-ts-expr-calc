import { describe, expect, it } from "vitest";
import type { OperatorLevel } from "#/config/operators.ts";
import { createGrammar, type Grammar } from "#/parsing/grammar.ts";
import { Parser } from "#/parsing/parser.ts";
import { Scanner } from "#/scanning/scanner.ts";
import { Source } from "#/source/source.ts";
import type { Expression } from "#/syntax-tree/expression.ts";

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

/** Parses `text` with `grammar` and writes the expression as an S-expression. */
function parse(text: string, grammar: Grammar): string {
    const parser = new Parser(new Scanner(new Source(text)), grammar);
    return toSExpression(parser.parse());
}

describe("createGrammar", () => {
    it("has parselets for numbers, parentheses and the config's operators", () => {
        const grammar = createGrammar();
        expect(new Set(grammar.prefix.keys())).toEqual(
            new Set(["number", "open-paren", "plus", "minus"]),
        );
        expect(new Set(grammar.infix.keys())).toEqual(
            new Set(["power", "multiply", "divide", "plus", "minus"]),
        );
    });

    it("numbers the levels from the number of levels down to 1", () => {
        const precedences = Array.from(
            createGrammar().infix,
            ([kind, parselet]) => [kind, parselet.precedence],
        );
        expect(Object.fromEntries(precedences)).toEqual({
            power: 4,
            multiply: 2,
            divide: 2,
            plus: 1,
            minus: 1,
        });
    });

    it("makes the operators of a level bind more tightly than the later ones", () => {
        const grammar = createGrammar([
            {
                fixity: "infix",
                associativity: "left",
                operators: { plus: "add" },
            },
            {
                fixity: "infix",
                associativity: "left",
                operators: { multiply: "multiply" },
            },
        ]);
        expect(parse("1 + 2 * 3", grammar)).toBe("(multiply (add 1 2) 3)");
        expect(parse("1 * 2 + 3", grammar)).toBe("(multiply 1 (add 2 3))");
    });

    it("gives infix operators the associativity of their level", () => {
        const grammar = createGrammar([
            {
                fixity: "infix",
                associativity: "right",
                operators: { minus: "subtract" },
            },
            {
                fixity: "infix",
                associativity: "left",
                operators: { power: "power" },
            },
        ]);
        expect(parse("1 - 2 - 3", grammar)).toBe("(subtract 1 (subtract 2 3))");
        expect(parse("2 ** 3 ** 2", grammar)).toBe("(power (power 2 3) 2)");
    });

    it("gives prefix operators the precedence of their level", () => {
        const grammar = createGrammar([
            {
                fixity: "infix",
                associativity: "left",
                operators: { plus: "add" },
            },
            { fixity: "prefix", operators: { minus: "negate" } },
            {
                fixity: "infix",
                associativity: "left",
                operators: { multiply: "multiply" },
            },
        ]);
        expect(parse("-1 + 2", grammar)).toBe("(negate (add 1 2))");
        expect(parse("-1 * 2", grammar)).toBe("(multiply (negate 1) 2)");
    });

    it("has only numbers and parentheses without any levels", () => {
        const grammar = createGrammar([]);
        expect(parse("(1)", grammar)).toBe("1");
        expect(() => parse("1 + 2", grammar)).toThrow(
            'expected the end of the input, but found "+"',
        );
    });

    it.each<[string, OperatorLevel[], string]>([
        [
            "two infix operators",
            [
                {
                    fixity: "infix",
                    associativity: "left",
                    operators: { plus: "add" },
                },
                {
                    fixity: "infix",
                    associativity: "right",
                    operators: { plus: "power" },
                },
            ],
            'two infix parselets for "plus" tokens',
        ],
        [
            "two prefix operators",
            [
                { fixity: "prefix", operators: { minus: "negate" } },
                { fixity: "prefix", operators: { minus: "plus" } },
            ],
            'two prefix parselets for "minus" tokens',
        ],
        [
            "a prefix operator and parentheses",
            [{ fixity: "prefix", operators: { "open-paren": "negate" } }],
            'two prefix parselets for "open-paren" tokens',
        ],
    ])("throws for a kind of token with %s", (_, levels, message) => {
        expect(() => createGrammar(levels)).toThrow(message);
    });
});
