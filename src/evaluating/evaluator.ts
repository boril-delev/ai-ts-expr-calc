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
     */
    // TODO: Limit how deep a syntax tree can be, or evaluate without
    // recursion. A tree thousands of levels deep overflows the call stack,
    // which throws a RangeError rather than an InputError. Limiting how
    // deeply expressions can nest (see Parser.parseExpression) would not be
    // enough: the parser builds a chain of left-associative operators in a
    // loop, so `1 + 1 + ... + 1` with thousands of terms parses, but
    // overflows here.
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
