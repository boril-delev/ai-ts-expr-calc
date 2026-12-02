import { type Expression, operandsOf } from "./expression.ts";

/**
 * Measures how deep the tree of an expression is, which is how deeply its
 * operations nest: a number is 0 levels deep, and an operation is one level
 * deeper than its deepest operand.
 *
 * It remembers the depth of each expression that it measures, so it measures
 * an operation whose operands it has measured without measuring them again.
 * That lets the parser measure each operation as it builds it, in constant
 * time.
 */
export class DepthMeter {
    readonly #depths = new WeakMap<Expression, number>();

    /**
     * Measures the operands that it hasn't measured yet first, recursively, so
     * measuring a deep tree that it hasn't measured could overflow the call
     * stack.
     */
    measure(expression: Expression): number {
        let depth = this.#depths.get(expression);
        if (depth === undefined) {
            depth = Math.max(
                0,
                ...operandsOf(expression).map(
                    (operand) => this.measure(operand) + 1,
                ),
            );
            this.#depths.set(expression, depth);
        }
        return depth;
    }
}
