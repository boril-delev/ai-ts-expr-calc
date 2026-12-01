import { Readable, Writable } from "node:stream";
import { describe, expect, it } from "vitest";
import { Calculator } from "#/calculator/calculator.ts";
import { Repl } from "#/repl/repl.ts";

/** Collects what is written to it as text. */
class Output extends Writable {
    text = "";

    override _write(
        chunk: Buffer,
        _encoding: BufferEncoding,
        callback: () => void,
    ): void {
        this.text += chunk.toString();
        callback();
    }
}

class BrokenCalculator extends Calculator {
    override calculate(): number {
        throw new Error("a bug");
    }
}

/** Runs a REPL on `input`, and returns what it wrote. */
async function session(input: string): Promise<string> {
    const output = new Output();
    await new Repl(Readable.from([input]), output).run();
    return output.text;
}

describe("Repl", () => {
    it("runs the README's example session", async () => {
        const input = "1 + 2 * 3\n2 ** 3 ** 2\n-2 ** 2\n1 / 0\n1 + $\nquit\n";
        expect(await session(input)).toBe(
            '> 7\n> 512\n> -4\n> Infinity\n> error at column 5: unexpected character "$"\n> ',
        );
    });

    it("prints results as JavaScript does, except -0", async () => {
        expect(await session("0.1 + 0.2\n10 ** 21\n0 / 0\n-0\n")).toBe(
            "> 0.30000000000000004\n> 1e+21\n> NaN\n> -0\n> \n",
        );
    });

    it("prints the error in a line, with its column, and carries on", async () => {
        expect(await session("(1 + 2\n1 + 2\n")).toBe(
            '> error at column 7: expected ")", but found the end of the input\n> 3\n> \n',
        );
    });

    it("prints an error for an empty line", async () => {
        expect(await session("\n")).toBe(
            "> error at column 1: expected an expression, but found the end of the input\n> \n",
        );
    });

    it("ends at the end of the input, with a newline after the prompt", async () => {
        expect(await session("1 + 2")).toBe("> 3\n> \n");
    });

    describe("quit", () => {
        it("ends the REPL, without reading on", async () => {
            expect(await session("quit\n1 + 2\n")).toBe("> ");
        });

        it("can have spaces and tabs around it", async () => {
            expect(await session(" \tquit\t \n1 + 2\n")).toBe("> ");
        });

        it.each([
            ["QUIT", 'unexpected character "Q"'],
            ["quit now", 'unexpected character "q"'],
            // Like the calculator, it only skips spaces and tabs.
            ["quit ", 'unexpected character "q"'],
        ])("is not %j, which is calculated: %s", async (line, message) => {
            expect(await session(`${line}\n`)).toBe(
                `> error at column 1: ${message}\n> \n`,
            );
        });
    });

    it("ends with an error other than an InputError, which is a bug", async () => {
        const output = new Output();
        const repl = new Repl(
            Readable.from(["1 + 2\n2 + 3\n"]),
            output,
            new BrokenCalculator(),
        );
        await expect(repl.run()).rejects.toThrow("a bug");
        expect(output.text).toBe("> ");
    });
});
