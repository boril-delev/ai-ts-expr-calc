import { describe, expect, it } from "vitest";
import { type Expression, operandsOf } from "#/syntax-tree/expression.ts";

const ONE: Expression = { kind: "number", value: 1 };

const TWO: Expression = { kind: "number", value: 2 };

describe("operandsOf", () => {
    it("returns no operands for a number", () => {
        expect(operandsOf(ONE)).toEqual([]);
    });

    it("returns no operands for a variable", () => {
        expect(
            operandsOf({
                kind: "variable",
                variable: "result",
                position: { column: 1 },
            }),
        ).toEqual([]);
    });

    it("returns the operand of a unary operation", () => {
        expect(
            operandsOf({ kind: "unary", operator: "negate", operand: ONE }),
        ).toEqual([ONE]);
    });

    it("returns the operands of a binary operation, from left to right", () => {
        expect(
            operandsOf({
                kind: "binary",
                operator: "subtract",
                left: ONE,
                right: TWO,
            }),
        ).toEqual([ONE, TWO]);
    });
});
