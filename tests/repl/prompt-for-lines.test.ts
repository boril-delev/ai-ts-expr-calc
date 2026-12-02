import { PassThrough, Readable } from "node:stream";
import { describe, expect, it } from "vitest";
import { promptForLines } from "#/repl/prompt-for-lines.ts";
import { Output } from "#tests/helpers/output.ts";

/**
 * An output whose reader reads its first `count` writes, then closes it, as
 * `head` does: each write after that fails with `error`.
 */
class ClosingOutput extends Output {
    #writesLeft: number;

    readonly #error: Error;

    constructor(count: number, error: Error) {
        super();
        this.#writesLeft = count;
        this.#error = error;
    }

    override _write(
        chunk: Buffer,
        encoding: BufferEncoding,
        callback: (error?: Error) => void,
    ): void {
        if (this.#writesLeft === 0) {
            callback(this.#error);
            return;
        }
        this.#writesLeft--;
        super._write(chunk, encoding, callback);
    }
}

/** The error of a write to a pipe that its reader has closed */
function brokenPipe(): Error {
    return Object.assign(new Error("write EPIPE"), { code: "EPIPE" });
}

/** An input that never ends, with `text` to read */
function endlessInput(text: string): PassThrough {
    const input = new PassThrough();
    input.write(text);
    return input;
}

/**
 * Prompts with "> " for the lines of an input that comes in `chunks`, and
 * returns what was written. Each line is written back in brackets, and "stop"
 * stops.
 */
async function transcript(...chunks: string[]): Promise<string> {
    const output = new Output();
    await promptForLines(Readable.from(chunks), output, "> ", (line) => {
        output.write(`[${line}]\n`);
        return line === "stop" ? "stop" : "continue";
    });
    return output.text;
}

describe("promptForLines", () => {
    it("prompts for each line, and hands it on", async () => {
        expect(await transcript("1 + 2\n3\n")).toBe("> [1 + 2]\n> [3]\n> \n");
    });

    it("prompts with the prompt that it is given", async () => {
        const output = new Output();
        await promptForLines(Readable.from(["1\n"]), output, "? ", () => {
            return "continue";
        });
        expect(output.text).toBe("? ? \n");
    });

    it("stops when the handler says so, without handing on the lines after", async () => {
        expect(await transcript("1\nstop\n2\n")).toBe("> [1]\n> [stop]\n");
    });

    it("ends with a newline after the prompt when the input ends", async () => {
        expect(await transcript("")).toBe("> \n");
    });

    it("hands on a last line without a line break", async () => {
        expect(await transcript("1\n2")).toBe("> [1]\n> [2]\n> \n");
    });

    it("takes \\r\\n as a line break", async () => {
        expect(await transcript("1\r\n2\r\n")).toBe("> [1]\n> [2]\n> \n");
    });

    it("puts together a line that comes in several chunks", async () => {
        expect(await transcript("1", " + 2\n3", "\n")).toBe(
            "> [1 + 2]\n> [3]\n> \n",
        );
    });

    it("rejects with what the handler throws, without handing on the lines after", async () => {
        const output = new Output();
        const lines: string[] = [];
        const error = new Error("a bug");
        const prompting = promptForLines(
            Readable.from(["1\nbug\n2\n"]),
            output,
            "> ",
            (line) => {
                lines.push(line);
                if (line === "bug") {
                    throw error;
                }
                return "continue";
            },
        );
        await expect(prompting).rejects.toBe(error);
        expect(lines).toEqual(["1", "bug"]);
        expect(output.text).toBe("> > ");
    });

    describe("when the output is closed (a broken pipe)", () => {
        it("stops, without an error, even though the input goes on", async () => {
            // The reader reads the first prompt, and the second one fails.
            const output = new ClosingOutput(1, brokenPipe());
            await promptForLines(
                endlessInput("1\n"),
                output,
                "> ",
                () => "continue",
            );
            expect(output.text).toBe("> ");
        });

        it("ignores the error once it has stopped, such as for the newline at the end of the input", async () => {
            // The reader reads both prompts, and the newline fails.
            const output = new ClosingOutput(2, brokenPipe());
            const closed = new Promise((resolve) => {
                output.on("close", resolve);
            });
            await promptForLines(
                Readable.from(["1\n"]),
                output,
                "> ",
                () => "continue",
            );
            // The error comes after the write, once promptForLines has
            // returned. The output closes once the error is handled.
            await closed;
            expect(output.text).toBe("> > ");
        });
    });

    it("rejects with any other error of the output", async () => {
        const error = Object.assign(new Error("write EIO"), { code: "EIO" });
        const prompting = promptForLines(
            endlessInput("1\n"),
            new ClosingOutput(1, error),
            "> ",
            () => "continue",
        );
        await expect(prompting).rejects.toBe(error);
    });
});
