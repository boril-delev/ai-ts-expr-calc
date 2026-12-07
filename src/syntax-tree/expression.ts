import type { Position } from "#/source/position.ts";

// TODO: Give the other nodes their positions in the input too, if something
// after the parser ever needs to report an error in them.
export type Expression =
    NumberExpression | VariableExpression | UnaryExpression | BinaryExpression;

export interface NumberExpression {
    readonly kind: "number";
    readonly value: number;
}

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
