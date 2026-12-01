import { describe, expect, it } from "vitest";
import { OPERATIONS } from "#/evaluating/operations.ts";

const { unary, binary } = OPERATIONS;

describe("OPERATIONS", () => {
    describe("unary", () => {
        it.each([
            [2, 2],
            [-0, -0],
            [NaN, NaN],
        ])("plus(%s) is %s", (operand, result) => {
            expect(unary.plus(operand)).toBe(result);
        });

        it.each([
            [2, -2],
            [-2, 2],
            [0, -0],
            [-0, 0],
            [Infinity, -Infinity],
            [NaN, NaN],
        ])("negate(%s) is %s", (operand, result) => {
            expect(unary.negate(operand)).toBe(result);
        });
    });

    describe("binary", () => {
        it.each([
            [1, 2, 3],
            // 0.1 and 0.2 are not exact as 64-bit floats.
            [0.1, 0.2, 0.30000000000000004],
            [-0, -0, -0],
            [-0, 0, 0],
            [Number.MAX_VALUE, Number.MAX_VALUE, Infinity],
            [Infinity, -Infinity, NaN],
        ])("add(%s, %s) is %s", (left, right, result) => {
            expect(binary.add(left, right)).toBe(result);
        });

        it.each([
            [5, 2, 3],
            [2, 5, -3],
            [2, 2, 0],
            [-0, 0, -0],
            [Infinity, Infinity, NaN],
        ])("subtract(%s, %s) is %s", (left, right, result) => {
            expect(binary.subtract(left, right)).toBe(result);
        });

        it.each([
            [2, 3, 6],
            [-1, 0, -0],
            [Number.MAX_VALUE, 2, Infinity],
            [Infinity, 0, NaN],
        ])("multiply(%s, %s) is %s", (left, right, result) => {
            expect(binary.multiply(left, right)).toBe(result);
        });

        it.each([
            [1, 4, 0.25],
            [1, 3, 0.3333333333333333],
            [1, 0, Infinity],
            [-1, 0, -Infinity],
            [1, -0, -Infinity],
            [0, 0, NaN],
        ])("divide(%s, %s) is %s", (left, right, result) => {
            expect(binary.divide(left, right)).toBe(result);
        });

        it.each([
            [2, 10, 1024],
            [2, -1, 0.5],
            [4, 0.5, 2],
            [-2, 3, -8],
            [0, 0, 1],
            [2, 1024, Infinity],
            // A negative number to a power that is not an integer
            [-8, 1 / 3, NaN],
            // JavaScript's `**`, unlike C's `pow`, which gives 1
            [1, Infinity, NaN],
        ])("power(%s, %s) is %s", (left, right, result) => {
            expect(binary.power(left, right)).toBe(result);
        });
    });
});
