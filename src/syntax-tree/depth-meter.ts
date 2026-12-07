import { type Expression, operandsOf } from "./expression.ts";

export class DepthMeter {
    readonly #depths = new WeakMap<Expression, number>();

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
