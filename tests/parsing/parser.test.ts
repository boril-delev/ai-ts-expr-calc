import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { DEPTH_LIMITS, type DepthLimits } from "#/config/limits.ts";
import {
    type Associativity,
    OPERATOR_LEVELS,
    type OperatorLevel,
} from "#/config/operators.ts";
import { SYMBOLS } from "#/config/syntax.ts";
import { createGrammar } from "#/parsing/grammar.ts";
import { Parser } from "#/parsing/parser.ts";
import { Scanner } from "#/scanning/scanner.ts";
import { Source } from "#/source/source.ts";
import type {
    BinaryOperator,
    Expression,
    UnaryOperator,
} from "#/syntax-tree/expression.ts";
import { inputErrorOf } from "#tests/helpers/input-error.ts";
import {
    binary,
    number,
    toSExpression,
    unary,
    variable,
} from "#tests/helpers/syntax-tree.ts";

function parserOf(text: string): Parser {
    return new Parser(new Scanner(new Source(text)));
}

function parse(text: string): string {
    return toSExpression(parserOf(text).parse());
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

    describe("variables", () => {
        it.each([
            ["result", "result"],
            ["(result)", "result"],
            ["-result", "(negate result)"],
            ["result + 1", "(add result 1)"],
            ["2 ** result", "(power 2 result)"],
            ["result * result", "(multiply result result)"],
        ])("parses %s as %s", (text, expected) => {
            expect(parse(text)).toBe(expected);
        });

        it("gives a variable the position of its keyword", () => {
            expect(parserOf("1 + result").parse()).toEqual(
                binary("add", number(1), variable("result", 5)),
            );
        });

        it.each([
            [
                "result result",
                'expected an operator or the end of the input, but found "result"',
                8,
            ],
            [
                "result 2",
                'expected an operator or the end of the input, but found "2"',
                8,
            ],
            [
                "2 result",
                'expected an operator or the end of the input, but found "result"',
                3,
            ],
        ])("rejects %j: %s at column %i", (text, message, column) => {
            expect(inputErrorOf(() => parse(text))).toEqual({
                message,
                column,
            });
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
            // Where an expression is expected, a `)` is a token that can't
            // start one, even if it closes nothing.
            ["1 + )", 'expected an expression, but found ")"', 5],
            // After an expression, an operator could also go there.
            ["(1 2)", 'expected an operator or ")", but found "2"', 4],
            // Whitespace can't go inside a number.
            [
                "1 2",
                'expected an operator or the end of the input, but found "2"',
                3,
            ],
            [
                "2 (3)",
                'expected an operator or the end of the input, but found "("',
                3,
            ],
            // After the whole expression, a `)` closes nothing.
            ["1 + 2)", 'unmatched ")"', 6],
            ["1 )", 'unmatched ")"', 3],
            ["(1))", 'unmatched ")"', 4],
        ])("rejects %j: %s at column %i", (text, message, column) => {
            expect(inputErrorOf(() => parse(text))).toEqual({
                message,
                column,
            });
        });

        it.each([
            ["(1 + 2", 7, 1],
            // The innermost one finds the end of the input first.
            ["((1 + 2", 8, 2],
            // The note is at the parenthesis that is still open, not at the
            // last one.
            ["(1 * (2)", 9, 1],
        ])(
            "rejects %j as an unclosed parenthesis at the end of the input (column %i), with a note at column %i",
            (text, column, noteColumn) => {
                expect(inputErrorOf(() => parse(text))).toEqual({
                    message: "unclosed parenthesis",
                    column,
                    notes: [
                        {
                            message: "parenthesis opened here",
                            column: noteColumn,
                        },
                    ],
                });
            },
        );

        it("expects an operator after an expression only if the grammar has some", () => {
            function parseWithoutOperators(text: string): string {
                const scanner = new Scanner(new Source(text));
                return toSExpression(
                    new Parser(scanner, createGrammar([])).parse(),
                );
            }
            expect(inputErrorOf(() => parseWithoutOperators("1 2"))).toEqual({
                message: 'expected the end of the input, but found "2"',
                column: 3,
            });
            expect(inputErrorOf(() => parseWithoutOperators("(1 2)"))).toEqual({
                message: 'expected ")", but found "2"',
                column: 4,
            });
        });

        it("reports the first error, without scanning past it", () => {
            expect(inputErrorOf(() => parse("1 + * $"))).toEqual({
                message: 'expected an expression, but found "*"',
                column: 5,
            });
            expect(inputErrorOf(() => parse("1 2 $"))).toEqual({
                message:
                    'expected an operator or the end of the input, but found "2"',
                column: 3,
            });
        });

        it("passes on the scanner's errors", () => {
            expect(inputErrorOf(() => parse("1 + $"))).toEqual({
                message: 'unexpected character "$"',
                column: 5,
            });
            expect(inputErrorOf(() => parse("(2 + 5."))).toEqual({
                message: 'expected a digit after "."',
                column: 7,
            });
        });
    });

    describe("depth limits", () => {
        function parseWithin(limits: DepthLimits, text: string): string {
            const scanner = new Scanner(new Source(text));
            return toSExpression(
                new Parser(scanner, createGrammar(), limits).parse(),
            );
        }

        describe("nesting", () => {
            it.each([
                ["(1)", 1],
                ["((1))", 2],
                ["--1", 2],
                ["2 ** 2 ** 1", 2],
                ["-(-(1))", 4],
                // The right operand of an infix operator is nested one level
                // deeper, but not the left one.
                ["1 - 2 - 3", 1],
                ["1 + 2 * 3", 2],
                ["((1) - 2) - 3", 2],
            ])("nests %s to a depth of %i", (text, depth) => {
                const limits = { nesting: depth, tree: 100 };
                expect(() => parseWithin(limits, text)).not.toThrow();
                expect(
                    inputErrorOf(() =>
                        parseWithin({ ...limits, nesting: depth - 1 }, text),
                    ),
                ).toMatchObject({ message: "expression is nested too deeply" });
            });

            // At the first token of the expression that is nested too deeply
            it.each([
                ["(((1)))", 4],
                ["---1", 4],
                ["2 ** 2 ** 2 ** 1", 16],
                ["1 + 2 * (3)", 10],
                ["(((", 4],
            ])(
                "rejects %j, which nests 3 levels deep, at column %i",
                (text, column) => {
                    expect(
                        inputErrorOf(() =>
                            parseWithin({ nesting: 2, tree: 100 }, text),
                        ),
                    ).toEqual({
                        message: "expression is nested too deeply",
                        column,
                    });
                },
            );

            it("rejects an expression nested too deeply before scanning past its first token", () => {
                expect(
                    inputErrorOf(() =>
                        parseWithin({ nesting: 2, tree: 100 }, "(((1 $"),
                    ),
                ).toEqual({
                    message: "expression is nested too deeply",
                    column: 4,
                });
            });
        });

        describe("tree depth", () => {
            it.each([
                ["-1", 1],
                ["1 - 2 - 3", 2],
                ["1 - (2 - 3)", 2],
                ["2 ** 3 ** 4", 2],
                ["-(1 + 2) * 3", 3],
                // Parentheses leave no node in the tree.
                ["(((1 + 2))) * 3", 2],
            ])("nests the operations of %s to a depth of %i", (text, depth) => {
                const limits = { nesting: 100, tree: depth };
                expect(() => parseWithin(limits, text)).not.toThrow();
                expect(
                    inputErrorOf(() =>
                        parseWithin({ ...limits, tree: depth - 1 }, text),
                    ),
                ).toMatchObject({
                    message: "operations are nested too deeply",
                });
            });

            // At the operator that nests the operations too deeply
            it.each([
                ["1 + 2 + 3 + 4", 11],
                ["---1", 1],
                ["-(1 + 2 + 3)", 1],
                ["1 * (2 + 3 + 4)", 3],
                ["2 ** 3 ** 4 ** 5", 3],
            ])(
                "rejects %j, whose operations nest 3 levels deep, at column %i",
                (text, column) => {
                    expect(
                        inputErrorOf(() =>
                            parseWithin({ nesting: 100, tree: 2 }, text),
                        ),
                    ).toEqual({
                        message: "operations are nested too deeply",
                        column,
                    });
                },
            );

            it("measures an operation once its operands are parsed, so it finds an error in them first", () => {
                expect(
                    inputErrorOf(() =>
                        parseWithin({ nesting: 100, tree: 2 }, "1 + 2 + 3 + $"),
                    ),
                ).toEqual({ message: 'unexpected character "$"', column: 13 });
            });
        });

        describe("by default", () => {
            function nestedParentheses(depth: number): string {
                return `${"(".repeat(depth)}1${")".repeat(depth)}`;
            }

            /** `1 + 1 + ... + 1`, whose nth `+` is at column 4n - 1 */
            function additions(count: number): string {
                return `1${" + 1".repeat(count)}`;
            }

            it("lets expressions nest DEPTH_LIMITS.nesting levels deep", () => {
                const { nesting } = DEPTH_LIMITS;
                expect(parse(nestedParentheses(nesting))).toBe("1");
                expect(
                    inputErrorOf(() => parse(nestedParentheses(nesting + 1))),
                ).toEqual({
                    message: "expression is nested too deeply",
                    column: nesting + 2,
                });
            });

            it("lets operations nest DEPTH_LIMITS.tree levels deep", () => {
                const { tree } = DEPTH_LIMITS;
                expect(() => parse(additions(tree))).not.toThrow();
                expect(inputErrorOf(() => parse(additions(tree + 1)))).toEqual({
                    message: "operations are nested too deeply",
                    column: 4 * (tree + 1) - 1,
                });
            });
        });
    });

    // Property-based tests: fast-check generates syntax trees, and the parser
    // must parse each one back from its text.
    describe("any syntax tree", () => {
        /** How the parser reads an operator */
        interface OperatorSyntax {
            /** A symbol that makes the operator's kind of token */
            readonly symbol: string;
            /** The precedence that `createGrammar` gives the operator's level */
            readonly precedence: number;
            /**
             * The precedence that the parser parses the operand (the right
             * one, of an infix operator) at: the operand takes in the infix
             * operators of a higher precedence.
             */
            readonly operandPrecedence: number;
        }

        /**
         * Prints syntax trees as expressions, with only the parentheses that a
         * parser with the same levels of operators needs to parse each one
         * back into the same tree.
         */
        class Printer {
            readonly #syntax = new Map<
                UnaryOperator | BinaryOperator,
                OperatorSyntax
            >();

            constructor(levels: readonly OperatorLevel[] = OPERATOR_LEVELS) {
                for (const [index, level] of levels.entries()) {
                    const precedence = levels.length - index;
                    const operandPrecedence =
                        level.fixity === "infix" &&
                        level.associativity === "right"
                            ? precedence - 1
                            : precedence;
                    for (const [symbol, kind] of Object.entries(SYMBOLS)) {
                        const operator = level.operators[kind];
                        if (operator !== undefined) {
                            this.#syntax.set(operator, {
                                symbol,
                                precedence,
                                operandPrecedence,
                            });
                        }
                    }
                }
            }

            print(expression: Expression): string {
                return this.#print(expression, 0);
            }

            /**
             * @param follower The precedence of the infix operator after the
             *     expression, or 0 if there is none.
             */
            #print(expression: Expression, follower: number): string {
                switch (expression.kind) {
                case "number":
                    return String(expression.value);
                case "variable":
                    return expression.variable;
                case "unary": {
                    const { symbol, operandPrecedence } = this.#syntaxOf(
                        expression.operator,
                    );
                    const operand = this.#printOperand(
                        expression.operand,
                        operandPrecedence,
                        follower,
                    );
                    return `${symbol}${operand}`;
                }
                case "binary": {
                    const { symbol, precedence, operandPrecedence } =
                        this.#syntaxOf(expression.operator);
                    // The left operand needs parentheses only if it would take
                    // in this operator, which follows it.
                    const left = this.#printOperand(
                        expression.left,
                        0,
                        precedence,
                    );
                    const right = this.#printOperand(
                        expression.right,
                        operandPrecedence,
                        follower,
                    );
                    return `${left} ${symbol} ${right}`;
                }
                }
            }

            /**
             * Prints an operand that the parser parses at `precedence`, and
             * that the infix operator of precedence `follower` follows (0 if
             * none does), in parentheses if the parser would read it otherwise.
             */
            #printOperand(
                operand: Expression,
                precedence: number,
                follower: number,
            ): string {
                if (operand.kind === "number" || operand.kind === "variable") {
                    return this.#print(operand, follower);
                }
                const syntax = this.#syntaxOf(operand.operator);
                // Any operand can start with a prefix operator, but a binary
                // operation is taken in only if it binds more tightly.
                const isTakenIn =
                    operand.kind === "unary" || syntax.precedence > precedence;
                // Its last operand would take in the operator after it.
                const takesInFollower = syntax.operandPrecedence < follower;
                return isTakenIn && !takesInFollower
                    ? this.#print(operand, follower)
                    : `(${this.#print(operand, 0)})`;
            }

            #syntaxOf(
                operator: UnaryOperator | BinaryOperator,
            ): OperatorSyntax {
                const syntax = this.#syntax.get(operator);
                if (syntax === undefined) {
                    throw new Error(`no level has the operator "${operator}"`);
                }
                return syntax;
            }
        }

        const unaryOperators = OPERATOR_LEVELS.flatMap((level) =>
            level.fixity === "prefix" ? Object.values(level.operators) : [],
        );

        const binaryOperators = OPERATOR_LEVELS.flatMap((level) =>
            level.fixity === "infix" ? Object.values(level.operators) : [],
        );

        /** Any syntax tree of numbers and the operators of OPERATOR_LEVELS */
        const { expression: expressions } = fc.letrec<{
            expression: Expression;
        }>((tie) => ({
            // Numbers come first: deeper nodes tend to them, and failures
            // shrink to them. With a "medium" depth size, almost half of the
            // trees nest operations at least 3 levels deep.
            expression: fc.oneof(
                { depthSize: "medium", withCrossShrink: true },
                fc.nat({ max: 99 }).map((value) => number(value)),
                fc
                    .tuple(
                        fc.constantFrom(...unaryOperators),
                        tie("expression"),
                    )
                    .map(([operator, operand]) => unary(operator, operand)),
                fc
                    .tuple(
                        fc.constantFrom(...binaryOperators),
                        tie("expression"),
                        tie("expression"),
                    )
                    .map(([operator, left, right]) =>
                        binary(operator, left, right),
                    ),
            ),
        }));

        /**
         * The levels of OPERATOR_LEVELS in any order, and with any
         * associativity for the infix ones
         */
        const anyLevels = fc
            .tuple(
                ...OPERATOR_LEVELS.map((level): fc.Arbitrary<OperatorLevel> =>
                    level.fixity === "infix"
                        ? fc
                              .constantFrom<Associativity>("left", "right")
                              .map((associativity) => ({
                                  ...level,
                                  associativity,
                              }))
                        : fc.constant(level),
                ),
            )
            .chain((levels) =>
                fc.shuffledSubarray(levels, { minLength: levels.length }),
            );

        it.each([
            [
                "1 - 2 - 3",
                binary(
                    "subtract",
                    binary("subtract", number(1), number(2)),
                    number(3),
                ),
            ],
            [
                "1 - (2 - 3)",
                binary(
                    "subtract",
                    number(1),
                    binary("subtract", number(2), number(3)),
                ),
            ],
            [
                "1 + 2 * 3",
                binary(
                    "add",
                    number(1),
                    binary("multiply", number(2), number(3)),
                ),
            ],
            [
                "(1 + 2) * 3",
                binary(
                    "multiply",
                    binary("add", number(1), number(2)),
                    number(3),
                ),
            ],
            [
                "2 ** 3 ** 2",
                binary(
                    "power",
                    number(2),
                    binary("power", number(3), number(2)),
                ),
            ],
            [
                "(2 ** 3) ** 2",
                binary(
                    "power",
                    binary("power", number(2), number(3)),
                    number(2),
                ),
            ],
            ["-2 ** 2", unary("negate", binary("power", number(2), number(2)))],
            [
                "(-2) ** 2",
                binary("power", unary("negate", number(2)), number(2)),
            ],
            [
                "2 ** -1 * 3",
                binary(
                    "multiply",
                    binary("power", number(2), unary("negate", number(1))),
                    number(3),
                ),
            ],
            ["-(1 + 2)", unary("negate", binary("add", number(1), number(2)))],
            ["--2", unary("negate", unary("negate", number(2)))],
        ])(
            "is printed with only the parentheses that it needs, such as %s",
            (text, expression) => {
                expect(new Printer().print(expression)).toBe(text);
            },
        );

        it("is printed with an operation in parentheses if its last operand would take in the operator after it", () => {
            // Here `-a` binds less tightly than `a * b`, so `1 * -2 * 3` would
            // be `1 * -(2 * 3)`.
            const printer = new Printer([
                {
                    fixity: "infix",
                    associativity: "left",
                    operators: { multiply: "multiply" },
                },
                { fixity: "prefix", operators: { minus: "negate" } },
            ]);
            const expression = binary(
                "multiply",
                binary("multiply", number(1), unary("negate", number(2))),
                number(3),
            );
            expect(printer.print(expression)).toBe("1 * (-2) * 3");
        });

        // Both run 1,000 trees rather than fast-check's default of 100, since
        // a third of the trees are just a number. They take milliseconds.
        it("is parsed back from its text", () => {
            fc.assert(
                fc.property(expressions, (expression) => {
                    const text = new Printer().print(expression);
                    expect(parse(text), text).toBe(toSExpression(expression));
                }),
                { numRuns: 1000 },
            );
        });

        it("is parsed back from its text whatever the order and associativity of the levels of operators", () => {
            fc.assert(
                fc.property(anyLevels, expressions, (levels, expression) => {
                    const text = new Printer(levels).print(expression);
                    const parser = new Parser(
                        new Scanner(new Source(text)),
                        createGrammar(levels),
                    );
                    expect(toSExpression(parser.parse()), text).toBe(
                        toSExpression(expression),
                    );
                }),
                { numRuns: 1000 },
            );
        });
    });
});
