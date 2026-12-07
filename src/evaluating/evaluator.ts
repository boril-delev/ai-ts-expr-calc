import { InputError } from "#/errors/input-error.ts";
import type { Expression, Variable } from "#/syntax-tree/expression.ts";
import { OPERATIONS, type Operations } from "./operations.ts";

/** The values of the variables that have one. */
export type Variables = ReadonlyMap<Variable, number>;

const NO_VARIABLES: Variables = new Map();

/**
 * Calculates the value of an expression. It keeps nothing between
 * expressions: the values of the variables come with each one.
 */
export class Evaluator {
    readonly #operations: Operations;

    constructor(operations: Operations = OPERATIONS) {
        this.#operations = operations;
    }

    /**
     * Evaluates the left operand of a binary expression before the right
     * one, so that the error that comes first in the input is the one
     * reported.
     *
     * It recurses once per level of the tree, so a tree thousands of levels
     * deep would overflow the call stack. The parser limits how deep its trees
     * can be, well below that (see `DEPTH_LIMITS`).
     *
     * @throws {InputError} If the expression uses a variable that has no value
     *     in `variables`.
     */
    evaluate(
        expression: Expression,
        variables: Variables = NO_VARIABLES,
    ): number {
        switch (expression.kind) {
        case "number":
            return expression.value;
        case "variable": {
            const value = variables.get(expression.variable);
            if (value === undefined) {
                throw new InputError(
                    `"${expression.variable}" has no value yet`,
                    expression.position,
                );
            }
            return value;
        }
        case "unary": {
            const operation = this.#operations.unary[expression.operator];
            return operation(this.evaluate(expression.operand, variables));
        }
        case "binary": {
            const operation = this.#operations.binary[expression.operator];
            const left = this.evaluate(expression.left, variables);
            const right = this.evaluate(expression.right, variables);
            return operation(left, right);
        }
        }
    }
}
