import type {
    BinaryOperator,
    Expression,
    UnaryOperator,
    Variable,
} from "#/syntax-tree/expression.ts";

export function number(value: number): Expression {
    return { kind: "number", value };
}

/** @param column The column of the keyword that refers to the variable. */
export function variable(name: Variable, column = 1): Expression {
    return { kind: "variable", variable: name, position: { column } };
}

export function unary(
    operator: UnaryOperator,
    operand: Expression,
): Expression {
    return { kind: "unary", operator, operand };
}

export function binary(
    operator: BinaryOperator,
    left: Expression,
    right: Expression,
): Expression {
    return { kind: "binary", operator, left, right };
}

/**
 * Shows a syntax tree as an S-expression, such as `(add result (negate 2))`,
 * so that a test can compare a whole tree with a short string. It leaves out
 * the positions of variables.
 */
export function toSExpression(expression: Expression): string {
    switch (expression.kind) {
    case "number":
        return String(expression.value);
    case "variable":
        return expression.variable;
    case "unary":
        return `(${expression.operator} ${toSExpression(expression.operand)})`;
    case "binary": {
        const left = toSExpression(expression.left);
        const right = toSExpression(expression.right);
        return `(${expression.operator} ${left} ${right})`;
    }
    }
}
