import { Readable } from "node:stream";
import { describe, expect, it } from "vitest";
import { INITIAL_MESSAGE } from "#/config/repl.ts";
import { Calculator } from "#/evaluating/calculator.ts";
import { formatHelp } from "#/repl/format-help.ts";
import { Repl } from "#/repl/repl.ts";
import { Output } from "#tests/helpers/output.ts";
import { session, wholeSession } from "#tests/helpers/repl.ts";

class BrokenCalculator extends Calculator {
    override calculate(): number {
        throw new Error("a bug");
    }
}

describe("Repl", () => {
    it("prints the initial message once, before the first prompt", async () => {
        expect(await wholeSession("1\n2\n")).toBe(
            'Type ":help" for help or ":quit" to quit.\n> 1\n> 2\n> \n',
        );
    });

    it("prints results as JavaScript does, except -0", async () => {
        expect(await session("0.1 + 0.2\n10 ** 21\n0 / 0\n-0\n")).toBe(
            "> 0.30000000000000004\n> 1e+21\n> NaN\n> -0\n> \n",
        );
    });

    it("prints the error in a line, with its column, then its notes, and carries on", async () => {
        expect(await session("(1 + 2\n1 + 2\n")).toBe(
            "> col 7: error: unclosed parenthesis\ncol 1: note: parenthesis opened here\n> 3\n> \n",
        );
    });

    it("prints an error for an empty line", async () => {
        expect(await session("\n")).toBe(
            "> col 1: error: expected an expression, but found the end of the input\n> \n",
        );
    });

    it("ends at the end of the input, with a newline after the prompt", async () => {
        expect(await session("1 + 2")).toBe("> 3\n> \n");
    });

    describe("quit", () => {
        it("ends the REPL, without reading on", async () => {
            expect(await session(":quit\n1 + 2\n")).toBe("> ");
        });

        it("can have spaces and tabs around it", async () => {
            expect(await session(" \t:quit\t \n1 + 2\n")).toBe("> ");
        });

        it.each([
            ["QUIT", 'unknown identifier "QUIT"'],
            ["quit now", 'unknown identifier "quit"'],
            // Like the calculator, it only skips spaces and tabs.
            ["quit ", 'unknown identifier "quit"'],
        ])("is not %j, which is calculated: %s", async (line, message) => {
            expect(await session(`${line}\n`)).toBe(
                `> col 1: error: ${message}\n> \n`,
            );
        });
    });

    describe("help", () => {
        it("prints the help, and carries on", async () => {
            expect(await session(" :help\t\n1 + 2\n")).toBe(
                `> ${formatHelp()}\n> 3\n> \n`,
            );
        });

        it("takes no argument", async () => {
            expect(await session(":help me\n")).toBe(
                '> col 7: error: ":help" takes no argument\n> \n',
            );
        });
    });

    describe("tree", () => {
        it("prints the syntax tree of an expression, and carries on", async () => {
            expect(await session(":tree 1 + -2\n1 + 2\n")).toBe(
                "> add\n├── 1\n└── negate\n    └── 2\n> 3\n> \n",
            );
        });

        it("prints an error in the expression with its column in the line, then its notes", async () => {
            expect(await session(" :tree (1 + 2\n:tree 1 + $\n")).toBe(
                '> col 14: error: unclosed parenthesis\ncol 8: note: parenthesis opened here\n> col 11: error: unexpected character "$"\n> \n',
            );
        });

        it("needs an expression", async () => {
            expect(await session(":tree\n")).toBe(
                "> col 6: error: expected an expression, but found the end of the input\n> \n",
            );
        });

        it("prints a variable, even before it has a value", async () => {
            expect(await session(":tree result * 2\n")).toBe(
                "> multiply\n├── result\n└── 2\n> \n",
            );
        });
    });

    describe("result", () => {
        it("is the result of the last line that was calculated", async () => {
            expect(await session("1 + 2\nresult + 1\nresult * result\n")).toBe(
                "> 3\n> 4\n> 16\n> \n",
            );
        });

        it("is an error at its column before the first result", async () => {
            expect(await session("1 + result\n")).toBe(
                '> col 5: error: "result" has no value yet\n> \n',
            );
        });

        it("is left as it was by an error or a command", async () => {
            expect(await session("2\n1 +\n:tree 5\n:help\nresult\n")).toBe(
                `> 2\n> col 4: error: expected an expression, but found the end of the input\n> 5\n> ${formatHelp()}\n> 2\n> \n`,
            );
        });
    });

    it("calculates a command's name without the prefix", async () => {
        expect(await session("quit\n1 + 2\n")).toBe(
            '> col 1: error: unknown identifier "quit"\n> 3\n> \n',
        );
    });

    it("prints the error in a command, with its column, and carries on", async () => {
        expect(await session(" :foo\n:quit now\n1 + 2\n")).toBe(
            '> col 2: error: unknown command ":foo"; type ":help" for a list of commands\n> col 7: error: ":quit" takes no argument\n> 3\n> \n',
        );
    });

    it("ends with an error other than an InputError, which is a bug", async () => {
        const output = new Output();
        const repl = new Repl(
            Readable.from(["1 + 2\n2 + 3\n"]),
            output,
            new BrokenCalculator(),
        );
        await expect(repl.run()).rejects.toThrow("a bug");
        expect(output.text).toBe(`${INITIAL_MESSAGE}\n> `);
    });
});
