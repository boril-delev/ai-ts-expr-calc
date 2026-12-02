/**
 * How deeply the input can nest. The parser recurses once per level that
 * expressions nest, and the evaluator and `formatTree` once per level that
 * operations nest, so input nested a few thousand levels deep would overflow
 * the call stack. The parser rejects input nested deeper than these limits,
 * which are well below that.
 */

export interface DepthLimits {
    /**
     * How many levels deep an expression can nest. Each expression in
     * parentheses, and each operand on the right of an operator, is one level
     * deeper than the expression around it, and the whole input is level 0.
     */
    readonly nesting: number;

    /**
     * How many levels deep operations can nest in the syntax tree. A number is
     * 0 levels deep, and an operation is one level deeper than its deepest
     * operand.
     */
    readonly tree: number;
}

export const DEPTH_LIMITS: DepthLimits = { nesting: 1000, tree: 1000 };
