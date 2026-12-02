import type { Expression } from "#/syntax-tree/expression.ts";
import { OPERATIONS, type Operations } from "./operations.ts";

export class Evaluator {
    readonly #operations: Operations;

    constructor(operations: Operations = OPERATIONS) {
        this.#operations = operations;
    }

    /**
     * Evaluates the left operand of a binary expression before the right
     * one, so that once evaluating can fail, the error that comes first in the
     * input is the one reported.
     *
     * It recurses once per level of the tree, so a tree thousands of levels
     * deep would overflow the call stack. The parser limits how deep its trees
     * can be, well below that (see `DEPTH_LIMITS`).
     */
    evaluate(expression: Expression): number {
        switch (expression.kind) {
        case "number":
            return expression.value;
        case "unary": {
            const operation = this.#operations.unary[expression.operator];
            return operation(this.evaluate(expression.operand));
        }
        case "binary": {
            const operation = this.#operations.binary[expression.operator];
            const left = this.evaluate(expression.left);
            const right = this.evaluate(expression.right);
            return operation(left, right);
        }
        }
    }
}
