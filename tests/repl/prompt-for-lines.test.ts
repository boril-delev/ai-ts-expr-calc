import { Readable, Writable } from "node:stream";
import { describe, expect, it } from "vitest";
import { promptForLines } from "#/repl/prompt-for-lines.ts";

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
});
