import { type Expression, operandsOf } from "#/syntax-tree/expression.ts";
import { formatResult } from "./format-result.ts";

export function formatTree(expression: Expression): string {
    const lines: string[] = [];
    addLines(lines, expression, "", "");
    return lines.join("\n");
}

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
