import { describe, expect, it } from "vitest";
import type { OperatorLevel } from "#/config/operators.ts";
import { type CommandInfo, COMMANDS } from "#/config/repl.ts";
import { keywordOf, SYMBOLS } from "#/config/syntax.ts";
import { VARIABLES } from "#/config/variables.ts";
import { formatHelp } from "#/repl/format-help.ts";

describe("formatHelp", () => {
    it("lists the commands, the operators by level, and the variables", () => {
        const commands: Record<string, CommandInfo> = {
            help: { command: "help", description: "show this help" },
            q: { command: "quit", description: "quit" },
        };
        expect(formatHelp(commands)).toBe(
            `Commands:
  :help  show this help
  :q     quit

Operators, from the lowest priority to the highest:
  a + b, a - b  addition, subtraction
  a * b, a / b  multiplication, division
  +a, -a        unary plus, unary minus
  a ** b        exponentiation
  (a)           parentheses

Variables:
  result  the result of the last calculation`,
        );
    });

    it("shows the parameter of a command that has one", () => {
        const commands: Record<string, CommandInfo> = {
            q: { command: "quit", description: "quit" },
            t: {
                command: "tree",
                parameter: "input",
                description: "show a tree",
            },
        };
        expect(formatHelp(commands)).toContain(
            "\n  :q          quit\n  :t <input>  show a tree\n",
        );
    });

    it("lists every command in the config by default", () => {
        const lines = formatHelp().split("\n");
        for (const [name, { description }] of Object.entries(COMMANDS)) {
            expect(lines).toContainEqual(
                expect.stringMatching(`^  :${name}\\b.*  ${description}$`),
            );
        }
    });

    it("lists the levels that it is given, from the last to the first", () => {
        const levels: OperatorLevel[] = [
            {
                fixity: "infix",
                associativity: "left",
                operators: { plus: "add" },
            },
            { fixity: "prefix", operators: { minus: "negate" } },
        ];
        expect(formatHelp({}, levels)).toBe(
            `Commands:

Operators, from the lowest priority to the highest:
  -a     unary minus
  a + b  addition
  (a)    parentheses

Variables:
  result  the result of the last calculation`,
        );
    });

    it("lists every symbol of an operator, and names it once", () => {
        const levels: OperatorLevel[] = [
            {
                fixity: "infix",
                associativity: "left",
                operators: { multiply: "multiply" },
            },
        ];
        const symbols = { ...SYMBOLS, "×": "multiply" } as const;
        expect(formatHelp({}, levels, symbols)).toContain(
            "\n  a * b, a × b  multiplication",
        );
    });

    it("shows the symbols that it is given for parentheses", () => {
        const symbols = { "[": "open-paren", "]": "close-paren" } as const;
        expect(formatHelp({}, [], symbols)).toContain("\n  [a]  parentheses");
    });

    it("lists every variable in the config by default", () => {
        const lines = formatHelp().split("\n");
        for (const { keyword, description } of Object.values(VARIABLES)) {
            expect(lines).toContainEqual(
                expect.stringMatching(
                    `^  ${keywordOf(keyword)}\\b.*  ${description}$`,
                ),
            );
        }
    });

    it("lists the variables that it is given, each with every keyword that refers to it", () => {
        const variables = {
            result: { keyword: "result", description: "the last result" },
        } as const;
        const keywords = { result: "result", ans: "result" } as const;
        expect(formatHelp({}, [], SYMBOLS, variables, keywords)).toBe(
            `Commands:

Operators, from the lowest priority to the highest:
  (a)  parentheses

Variables:
  result, ans  the last result`,
        );
    });
});
