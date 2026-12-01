import type {
    BinaryOperator,
    UnaryOperator,
} from "#/syntax-tree/expression.ts";

/**
 * How each operator calculates its result, by what it does. The operations
 * are records over every operator, so TypeScript rejects an operator that has
 * no operation.
 */
export interface Operations {
    readonly unary: Readonly<Record<UnaryOperator, UnaryOperation>>;
    readonly binary: Readonly<Record<BinaryOperator, BinaryOperation>>;
}

export type UnaryOperation = (operand: number) => number;

export type BinaryOperation = (left: number, right: number) => number;

/**
 * JavaScript's arithmetic, which never throws: `1 / 0` is `Infinity`, `0 / 0`
 * is `NaN`, and a result too large for a 64-bit float is `Infinity`.
 */
export const OPERATIONS: Operations = {
    unary: {
        plus: (operand) => operand,
        negate: (operand) => -operand,
    },
    binary: {
        add: (left, right) => left + right,
        subtract: (left, right) => left - right,
        multiply: (left, right) => left * right,
        divide: (left, right) => left / right,
        power: (left, right) => left ** right,
    },
};
