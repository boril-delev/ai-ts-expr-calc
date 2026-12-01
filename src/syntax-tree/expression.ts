/**
 * An expression: the syntax tree that the parser makes of the input, for the
 * evaluator to calculate. Parentheses leave no node: they only shape the tree.
 */
// TODO: Give each node its position in the input, if something after the
// parser ever needs to report an error in it.
export type Expression = NumberExpression | UnaryExpression | BinaryExpression;

/** A number, such as `3.14`. */
export interface NumberExpression {
    readonly kind: "number";
    /** The number's value, such as `0.5` for `00.50`. */
    readonly value: number;
}

/** An operator with one operand, such as `-2`. */
export interface UnaryExpression {
    readonly kind: "unary";
    /** What the operator does, such as `"negate"`. */
    readonly operator: UnaryOperator;
    readonly operand: Expression;
}

/** An operator with two operands, such as `1 + 2`. */
export interface BinaryExpression {
    readonly kind: "binary";
    /** What the operator does, such as `"add"`. */
    readonly operator: BinaryOperator;
    /** The operand before the operator. */
    readonly left: Expression;
    /** The operand after the operator. */
    readonly right: Expression;
}

/**
 * What a unary operator does. `config/operators.ts` says which operator does
 * what: `+a` is `"plus"` and `-a` is `"negate"`.
 */
export type UnaryOperator = "plus" | "negate";

/**
 * What a binary operator does. `config/operators.ts` says which operator does
 * what: `a + b` is `"add"`, `a - b` is `"subtract"`, `a * b` is `"multiply"`,
 * `a / b` is `"divide"` and `a ** b` is `"power"`.
 */
export type BinaryOperator =
    "add" | "subtract" | "multiply" | "divide" | "power";
