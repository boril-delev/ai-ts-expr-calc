import { InputError } from "#/errors/input-error.ts";
import type { Expression, Variable } from "#/syntax-tree/expression.ts";
import { OPERATIONS, type Operations } from "./operations.ts";

export type Variables = ReadonlyMap<Variable, number>;

const NO_VARIABLES: Variables = new Map();

export class Evaluator {
    readonly #operations: Operations;

    constructor(operations: Operations = OPERATIONS) {
        this.#operations = operations;
    }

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
