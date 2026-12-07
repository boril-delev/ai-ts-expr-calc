import { type Expression, operandsOf } from "#/syntax-tree/expression.ts";
import { formatResult } from "./format-result.ts";

/**
 * Formats a syntax tree with each node on a line of its own, and its operands
 * below it, joined to it by lines. An operation is shown by what its operator
 * does, such as `add`, a variable by what it is, such as `result`, and a
 * number as a result is.
 *
 * It recurses once per level of the tree, like the evaluator, so it also
 * relies on the parser's limit on how deep its trees can be (see
 * `DEPTH_LIMITS`).
 */
export function formatTree(expression: Expression): string {
    const lines: string[] = [];
    addLines(lines, expression, "", "");
    return lines.join("\n");
}

/**
 * Adds the lines of `expression` to `lines`.
 *
 * @param prefix What the first line, for the node itself, starts with.
 * @param operandPrefix What the lines of its operands start with.
 */
function addLines(
    lines: string[],
    expression: Expression,
    prefix: string,
    operandPrefix: string,
): void {
    lines.push(`${prefix}${labelOf(expression)}`);
    const operands = operandsOf(expression);
    for (const [index, operand] of operands.entries()) {
        const isLast = index === operands.length - 1;
        addLines(
            lines,
            operand,
            `${operandPrefix}${isLast ? "└── " : "├── "}`,
            `${operandPrefix}${isLast ? "    " : "│   "}`,
        );
    }
}

function labelOf(expression: Expression): string {
    switch (expression.kind) {
    case "number":
        return formatResult(expression.value);
    case "variable":
        return expression.variable;
    case "unary":
    case "binary":
        return expression.operator;
    }
}
