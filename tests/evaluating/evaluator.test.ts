import { describe, expect, it } from "vitest";
import { Evaluator } from "#/evaluating/evaluator.ts";
import { OPERATIONS } from "#/evaluating/operations.ts";
import type {
    BinaryOperator,
    Expression,
    UnaryOperator,
} from "#/syntax-tree/expression.ts";

function number(value: number): Expression {
    return { kind: "number", value };
}

function unary(operator: UnaryOperator, operand: Expression): Expression {
    return { kind: "unary", operator, operand };
}

function binary(
    operator: BinaryOperator,
    left: Expression,
    right: Expression,
): Expression {
    return { kind: "binary", operator, left, right };
}

describe("Evaluator", () => {
    it("evaluates a number to its value", () => {
        expect(new Evaluator().evaluate(number(0.5))).toBe(0.5);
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
