import type {
    BinaryOperator,
    UnaryOperator,
} from "#/syntax-tree/expression.ts";

export interface Operations {
    readonly unary: Readonly<Record<UnaryOperator, UnaryOperation>>;
    readonly binary: Readonly<Record<BinaryOperator, BinaryOperation>>;
}

export type UnaryOperation = (operand: number) => number;

export type BinaryOperation = (left: number, right: number) => number;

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
