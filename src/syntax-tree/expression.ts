/** Parentheses leave no node: they only shape the tree. */
// TODO: Give each node its position in the input, if something after the
// parser ever needs to report an error in it.
export type Expression = NumberExpression | UnaryExpression | BinaryExpression;

export interface NumberExpression {
    readonly kind: "number";
    readonly value: number;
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

export type UnaryOperator = "plus" | "negate";

export type BinaryOperator =
    "add" | "subtract" | "multiply" | "divide" | "power";

/**
 * Returns the operands of an operation, in the order they appear in the input,
 * or none for a number.
 */
export function operandsOf(expression: Expression): readonly Expression[] {
    switch (expression.kind) {
    case "number":
        return [];
    case "unary":
        return [expression.operand];
    case "binary":
        return [expression.left, expression.right];
    }
}
