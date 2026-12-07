import type { Position } from "#/source/position.ts";

/** Parentheses leave no node: they only shape the tree. */
// TODO: Give the other nodes their positions in the input too, if something
// after the parser ever needs to report an error in them.
export type Expression =
    NumberExpression | VariableExpression | UnaryExpression | BinaryExpression;

export interface NumberExpression {
    readonly kind: "number";
    readonly value: number;
}

/**
 * A variable can have no value when the evaluator needs it, so the node has
 * its position in the input, for the error.
 */
export interface VariableExpression {
    readonly kind: "variable";
    readonly variable: Variable;
    readonly position: Position;
}

export interface UnaryExpression {
    readonly kind: "unary";
    readonly operator: UnaryOperator;
    readonly operand: Expression;
}

export interface BinaryExpression {
    readonly kind: "binary";
    readonly operator: BinaryOperator;
    readonly left: Expression;
    readonly right: Expression;
}

export type Variable = "result";

export type UnaryOperator = "plus" | "negate";

export type BinaryOperator =
    "add" | "subtract" | "multiply" | "divide" | "power";

/**
 * Returns the operands of an operation, in the order they appear in the input,
 * or none for a number or a variable.
 */
export function operandsOf(expression: Expression): readonly Expression[] {
    switch (expression.kind) {
    case "number":
    case "variable":
        return [];
    case "unary":
        return [expression.operand];
    case "binary":
        return [expression.left, expression.right];
    }
}
