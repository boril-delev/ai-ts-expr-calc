import { describe, expect, it } from "vitest";
import { Evaluator } from "#/evaluating/evaluator.ts";
import { OPERATIONS } from "#/evaluating/operations.ts";
import type {
    BinaryOperator,
    UnaryOperator,
    Variable,
} from "#/syntax-tree/expression.ts";
import { inputErrorOf } from "#tests/helpers/input-error.ts";
import { binary, number, unary, variable } from "#tests/helpers/syntax-tree.ts";

describe("Evaluator", () => {
    it("evaluates a number to its value", () => {
        expect(new Evaluator().evaluate(number(0.5))).toBe(0.5);
    });

    describe("variables", () => {
        const variables = new Map<Variable, number>([["result", 3]]);

        it("evaluates a variable to its value", () => {
            expect(
                new Evaluator().evaluate(variable("result"), variables),
            ).toBe(3);
        });

        it("evaluates the variables in an operation", () => {
            // -result * result
            const expression = binary(
                "multiply",
                unary("negate", variable("result")),
                variable("result"),
            );
            expect(new Evaluator().evaluate(expression, variables)).toBe(-9);
        });

        it("rejects a variable without a value, at its position", () => {
            const evaluate = (): number =>
                new Evaluator().evaluate(variable("result", 5), new Map());
            expect(inputErrorOf(evaluate)).toEqual({
                message: '"result" has no value yet',
                column: 5,
            });
        });

        it("has no variables with a value by default", () => {
            expect(
                inputErrorOf(() =>
                    new Evaluator().evaluate(variable("result")),
                ),
            ).toMatchObject({ message: '"result" has no value yet' });
        });

        it("reports the first error in the input, in the left operand", () => {
            // result + result
            const expression = binary(
                "add",
                variable("result", 1),
                variable("result", 10),
            );
            expect(
                inputErrorOf(() => new Evaluator().evaluate(expression)),
            ).toMatchObject({ column: 1 });
        });
    });

    it.each<[UnaryOperator, number, number]>([
        ["plus", 2, 2],
        ["negate", 2, -2],
    ])("applies %s to %s, giving %s", (operator, operand, value) => {
        const expression = unary(operator, number(operand));
        expect(new Evaluator().evaluate(expression)).toBe(value);
    });

    it.each<[BinaryOperator, number, number, number]>([
        ["add", 5, 2, 7],
        ["subtract", 5, 2, 3],
        ["multiply", 5, 2, 10],
        ["divide", 5, 2, 2.5],
        ["power", 5, 2, 25],
    ])("applies %s to %s and %s, giving %s", (operator, left, right, value) => {
        const expression = binary(operator, number(left), number(right));
        expect(new Evaluator().evaluate(expression)).toBe(value);
    });

    it("evaluates the operands of an operator before applying it", () => {
        // -(1 + 2) * 2 ** 3
        const expression = binary(
            "multiply",
            unary("negate", binary("add", number(1), number(2))),
            binary("power", number(2), number(3)),
        );
        expect(new Evaluator().evaluate(expression)).toBe(-24);
    });

    it("evaluates the left operand before the right one", () => {
        const operands: [number, number][] = [];
        const evaluator = new Evaluator({
            ...OPERATIONS,
            binary: {
                ...OPERATIONS.binary,
                add: (left, right) => {
                    operands.push([left, right]);
                    return left + right;
                },
            },
        });
        // (1 + 2) * (3 + 4)
        evaluator.evaluate(
            binary(
                "multiply",
                binary("add", number(1), number(2)),
                binary("add", number(3), number(4)),
            ),
        );
        expect(operands).toEqual([
            [1, 2],
            [3, 4],
        ]);
    });

    it("calculates with the operations that it is given", () => {
        const evaluator = new Evaluator({
            unary: { ...OPERATIONS.unary, negate: (operand) => operand + 1 },
            binary: {
                ...OPERATIONS.binary,
                power: (left, right) => left * right,
            },
        });
        expect(evaluator.evaluate(unary("negate", number(2)))).toBe(3);
        expect(evaluator.evaluate(binary("power", number(2), number(5)))).toBe(
            10,
        );
    });
});
