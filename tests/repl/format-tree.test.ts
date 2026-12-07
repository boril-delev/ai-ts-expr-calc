import { describe, expect, it } from "vitest";
import { DEPTH_LIMITS } from "#/config/limits.ts";
import { formatTree } from "#/repl/format-tree.ts";
import type { Expression } from "#/syntax-tree/expression.ts";
import { binary, number, unary, variable } from "#tests/helpers/syntax-tree.ts";

describe("formatTree", () => {
    it.each([
        [7, "7"],
        [0.5, "0.5"],
        [1e21, "1e+21"],
    ])("formats the number %s as a result", (value, text) => {
        expect(formatTree(number(value))).toBe(text);
    });

    it("formats a variable by what it is", () => {
        expect(formatTree(variable("result"))).toBe("result");
        expect(formatTree(binary("add", variable("result"), number(1)))).toBe(
            "add\n├── result\n└── 1",
        );
    });

    it("puts the operand of a unary operation below it", () => {
        expect(formatTree(unary("negate", number(2)))).toBe("negate\n└── 2");
    });

    it("puts the operands of a binary operation below it, from left to right", () => {
        expect(formatTree(binary("subtract", number(1), number(2)))).toBe(
            "subtract\n├── 1\n└── 2",
        );
    });

    it("joins the operands of nested operations", () => {
        const tree = binary(
            "add",
            unary("negate", binary("power", number(2), number(3))),
            binary("multiply", unary("plus", number(4)), number(5)),
        );
        expect(formatTree(tree)).toBe(
            `add
├── negate
│   └── power
│       ├── 2
│       └── 3
└── multiply
    ├── plus
    │   └── 4
    └── 5`,
        );
    });

    it.each<[string, (tree: Expression) => Expression]>([
        ["left", (tree) => binary("add", tree, number(1))],
        ["right", (tree) => binary("power", number(1), tree)],
    ])(
        "formats a tree as deep as the limit allows on the %s, without overflowing the call stack",
        (_, nest) => {
            let tree = number(1);
            for (let depth = 0; depth < DEPTH_LIMITS.tree; depth++) {
                tree = nest(tree);
            }
            expect(formatTree(tree).split("\n")).toHaveLength(
                2 * DEPTH_LIMITS.tree + 1,
            );
        },
    );
});
